import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout/DashboardLayout";
import OverviewTab from "../../components/DeviceDetail/OverviewTab/OverviewTab";
import NetworkTab from "../../components/DeviceDetail/NetworkTab/NetworkTab";
import ProcessTab from "../../components/DeviceDetail/ProcessTab/ProcessTab";
import HistoryTab from "../../components/DeviceDetail/HistoryTab/HistoryTab";
// ✅ NOUVEAU — onglet dédié Switch/Routeur (à créer)
import NetworkDeviceTab from "../../components/DeviceDetail/NetworkDeviceTab/NetworkDeviceTab";
import {
  FiArrowLeft,
  FiTerminal,
  FiRefreshCw,
  FiServer,
  FiWifi,
  FiMonitor,
  FiAlertTriangle,
  FiActivity,
  FiBell,
  FiPower,
  FiRotateCcw,
  FiMoreVertical,
} from "react-icons/fi";
import {
  getDeviceDetailsService,
  getDeviceMetricsService,
  getDeviceMetricsHistoryService,
  getDeviceNetworkService,
  getDeviceProcessesService,
  getDeviceIncidentsService,
  executeDeviceActionService,
  // ✅ NOUVEAU — service pour Switch/Routeur
  getNetworkDeviceDetailsService,
} from "../../api/services/devicesService";
import "./DeviceDetail.scss";

// ✅ MODIFIÉ — deux jeux d'onglets selon le type d'équipement
const TABS_LINUX = [
  { key: "overview", label: "Aperçu" },
  { key: "network", label: "Réseau" },
  { key: "process", label: "Processus" },
  { key: "history", label: "Historique" },
];

const TABS_SNMP = [
  { key: "overview", label: "Aperçu" },
  { key: "network", label: "Réseau" },
  { key: "network-device", label: "Ports & Routes" },
  { key: "history", label: "Historique" },
];

const POLLING_METRICS = 5000;
const POLLING_HISTORY = 30000;

const iconMap = {
  Serveur: <FiServer />,
  Routeur: <FiWifi />,
  Switch: <FiWifi />,
  Poste: <FiMonitor />,
};

export default function DeviceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [device, setDevice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("overview");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const dropdownRef = useRef(null);

  // ── Fetch initial complet ──────────────────
  const fetchDevice = useCallback(
    async (showSpinner = true) => {
      try {
        if (showSpinner) setLoading(true);
        setError(null);

        // Charge les données communes en parallèle
        const [details, history, network, processes, incidents] =
          await Promise.all([
            getDeviceDetailsService(id),
            getDeviceMetricsHistoryService(id, 24).catch(() => null),
            getDeviceNetworkService(id).catch(() => null),
            getDeviceProcessesService(id).catch(() => null),
            getDeviceIncidentsService(id).catch(() => null),
          ]);

        // ✅ NOUVEAU — détecte si c'est un équipement SNMP (Switch/Routeur)
        const isSnmp = details?.ifaceType === "snmp";

        // ✅ NOUVEAU — charge les détails réseau SNMP seulement si nécessaire
        const networkDevice = isSnmp
          ? await getNetworkDeviceDetailsService(id).catch(() => null)
          : null;

        setDevice({
          ...details,
          metricsHistory: history?.history ?? [],
          interfaces: network?.interfaces ?? [],
          connections: network?.connections ?? [],
          // ✅ MODIFIÉ — processes peut venir avec un deviceType depuis le backend
          processes: processes?.processes ?? [],
          processSummary: processes?.summary ?? {},
          deviceType: isSnmp ? "snmp" : "linux",
          // ✅ NOUVEAU — données Switch/Routeur
          networkDevice: networkDevice ?? null,
          incidents: incidents?.incidents ?? [],
          incidentSummary: incidents?.summary ?? {},
        });
        setLastUpdate(new Date());
      } catch (err) {
        console.error("fetchDevice erreur :", err);
        setError(
          err.message || "Impossible de charger les détails de l'équipement",
        );
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [id],
  );

  // ── Polling métriques live (5s) ───────────
  const refreshMetrics = useCallback(async () => {
    try {
      const metrics = await getDeviceMetricsService(id);
      setDevice((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          metrics: { ...prev.metrics, ...(metrics.data ?? metrics) },
        };
      });
      setLastUpdate(new Date());
    } catch (err) {
      console.error("refreshMetrics erreur :", err);
    }
  }, [id]);

  // ── Polling historique (30s) ──────────────
  const refreshHistory = useCallback(async () => {
    try {
      const isSnmp = device?.ifaceType === "snmp";

      const [history, network, processes, incidents] = await Promise.all([
        getDeviceMetricsHistoryService(id, 24).catch(() => null),
        getDeviceNetworkService(id).catch(() => null),
        // ✅ MODIFIÉ — pas de poll processes pour SNMP
        isSnmp
          ? Promise.resolve(null)
          : getDeviceProcessesService(id).catch(() => null),
        getDeviceIncidentsService(id).catch(() => null),
      ]);

      // ✅ NOUVEAU — rafraîchit aussi les données réseau SNMP
      const networkDevice = isSnmp
        ? await getNetworkDeviceDetailsService(id).catch(() => null)
        : null;

      setDevice((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          metricsHistory: history?.history ?? prev.metricsHistory,
          interfaces: network?.interfaces ?? prev.interfaces,
          connections: network?.connections ?? prev.connections,
          processes: processes?.processes ?? prev.processes,
          incidents: incidents?.incidents ?? prev.incidents,
          // ✅ NOUVEAU
          networkDevice: networkDevice ?? prev.networkDevice,
        };
      });
    } catch (err) {
      console.error("refreshHistory erreur :", err);
    }
  }, [id, device?.ifaceType]);

  // ── Montage ────────────────────────────────
  useEffect(() => {
    fetchDevice();
  }, [fetchDevice]);

  // ── Polling métriques live ─────────────────
  useEffect(() => {
    if (!device) return;
    const interval = setInterval(refreshMetrics, POLLING_METRICS);
    return () => clearInterval(interval);
  }, [device?.id, refreshMetrics]);

  // ── Polling historique ─────────────────────
  useEffect(() => {
    if (!device) return;
    const interval = setInterval(refreshHistory, POLLING_HISTORY);
    return () => clearInterval(interval);
  }, [device?.id, refreshHistory]);

  // ── Fermer dropdown au clic extérieur ─────
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowActions(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // ── Actions ────────────────────────────────
  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchDevice(false);
  };

  const handleAction = async (action) => {
    setActionLoading(true);
    setShowActions(false);
    try {
      const res = await executeDeviceActionService(id, action);
      showNotif("success", res.message);
      if (["refresh", "acknowledge"].includes(action)) {
        setTimeout(() => fetchDevice(false), 1000);
      }
    } catch (err) {
      showNotif("error", `Erreur : ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const showNotif = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 3000);
  };

  if (loading)
    return (
      <DashboardLayout>
        <div className="dd-loading">
          <div className="spinner" />
          <p>Chargement des détails...</p>
        </div>
      </DashboardLayout>
    );

  if (error)
    return (
      <DashboardLayout>
        <div className="dd-error">
          <FiAlertTriangle size={48} />
          <h2>Erreur</h2>
          <p>{error}</p>
          <div className="dd-error-actions">
            <button className="dd-btn" onClick={() => navigate(-1)}>
              <FiArrowLeft /> Retour
            </button>
            <button
              className="dd-btn dd-btn--primary"
              onClick={() => fetchDevice()}
            >
              <FiRefreshCw /> Réessayer
            </button>
          </div>
        </div>
      </DashboardLayout>
    );

  // ✅ NOUVEAU — choisit le bon jeu d'onglets selon le type
  const isSnmp = device?.ifaceType === "snmp";
  const TABS = isSnmp ? TABS_SNMP : TABS_LINUX;

  return (
    <DashboardLayout>
      {notification && (
        <div
          className={`dd-notification dd-notification--${notification.type}`}
        >
          {notification.message}
        </div>
      )}

      {/* HEADER — inchangé */}
      <div className="dd-header">
        <button className="dd-back" onClick={() => navigate("/devices")}>
          <FiArrowLeft /> Équipements
        </button>

        <div className="dd-identity">
          <div className="dd-icon">{iconMap[device.type] || <FiServer />}</div>
          <div className="dd-info">
            <h1 className="dd-name">{device.name}</h1>
            <div className="dd-meta">
              <span>{device.ip}</span>
              <span>·</span>
              <span>{device.os}</span>
              <span>·</span>
              <span>Uptime : {device.uptime}</span>
              <span>·</span>
              <span className="dd-lastseen">
                Mis à jour{" "}
                {lastUpdate
                  ? lastUpdate.toLocaleTimeString("fr-FR", {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })
                  : new Date(device.lastSeen).toLocaleString("fr-FR")}
              </span>
            </div>
          </div>
          <span className={`dd-status ${device.status}`}>
            <span className="dd-dot" />
            {device.status === "online"
              ? "En ligne"
              : device.status === "warning"
                ? "Attention"
                : "Hors ligne"}
          </span>
        </div>

        <div className="dd-actions">
          <button
            className="dd-btn"
            onClick={() => navigate(`/remote?deviceId=${id}`)}
          >
            <FiTerminal /> WebSSH
          </button>
          <button
            className={`dd-btn ${isRefreshing ? "dd-btn--spinning" : ""}`}
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <FiRefreshCw /> Rafraîchir
          </button>
          <div className="dd-dropdown" ref={dropdownRef}>
            <button
              className="dd-btn dd-btn--icon"
              onClick={() => setShowActions((v) => !v)}
            >
              <FiMoreVertical />
            </button>
            {showActions && (
              <div className="dd-dropdown__menu">
                <button
                  onClick={() => handleAction("ping")}
                  disabled={actionLoading}
                >
                  <FiActivity /> Ping
                </button>
                <button
                  onClick={() => handleAction("acknowledge")}
                  disabled={actionLoading}
                >
                  <FiBell /> Acquitter les alertes
                </button>
                <hr />
                <button
                  onClick={() => handleAction("reboot")}
                  disabled={actionLoading}
                  className="text-warning"
                >
                  <FiRotateCcw /> Redémarrer
                </button>
                <button
                  onClick={() => handleAction("shutdown")}
                  disabled={actionLoading}
                  className="text-danger"
                >
                  <FiPower /> Arrêter
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ONGLETS — ✅ MODIFIÉ : dynamique selon isSnmp */}
      <div className="dd-tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`dd-tab ${tab === t.key ? "dd-tab-active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* CONTENU — ✅ MODIFIÉ : routage selon type */}
      <div className="dd-content">
        {tab === "overview" && <OverviewTab device={device} />}
        {tab === "network" && <NetworkTab device={device} />}
        {/* Linux uniquement */}
        {tab === "process" && !isSnmp && <ProcessTab device={device} />}
        {/* Switch/Routeur uniquement */}
        {tab === "network-device" && isSnmp && (
          <NetworkDeviceTab device={device} />
        )}
        {tab === "history" && <HistoryTab device={device} />}
      </div>
    </DashboardLayout>
  );
}
