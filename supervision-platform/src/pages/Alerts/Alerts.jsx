import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout/DashboardLayout";
import {
  FiCpu, FiServer, FiWifiOff, FiDatabase,
  FiActivity, FiAlertTriangle, FiX
} from "react-icons/fi";
import {
  getAlertsService,
  acknowledgeAlertService,
  resolveAlertService,
} from "../../api/services/alertsService";
import useToast from "../../hooks/useToast";
import Toast from "../../components/Toast/Toast";
import "./Alerts.scss";

const iconMap = {
  critical: <FiAlertTriangle />,
  warning:  <FiAlertTriangle />,
  info:     <FiActivity />,
};

const statusLabel = { ongoing: "En cours", ack: "Reconnu", resolved: "Résolu" };
const actionLabel  = { ongoing: "Reconnaître", ack: "Résoudre", resolved: null };

const filters = [
  { key: "all",      label: "Tous"           },
  { key: "critical", label: "Critiques"      },
  { key: "warning",  label: "Avertissements" },
  { key: "ongoing",  label: "En cours"       },
  { key: "ack",      label: "Reconnus"       },
  { key: "resolved", label: "Résolus"        },
];

export default function Alerts() {
  const [active, setActive]             = useState("all");
  const [alerts, setAlerts]             = useState([]);
  const [loading, setLoading]           = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const deviceFilter                    = searchParams.get("device");
  const { toast, showToast }            = useToast();

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const result = await getAlertsService();
        setAlerts(result.data);
      } catch (err) {
        showToast(err.message, "error");
      } finally {
        setLoading(false);
      }
    };
    fetchAlerts();
  }, []);

  const clearDeviceFilter = () => setSearchParams({});

  const filtered = alerts.filter(a => {
    if (deviceFilter && a.device !== deviceFilter) return false;
    if (active === "all")      return true;
    if (active === "critical") return a.level === "critical";
    if (active === "warning")  return a.level === "warning";
    return a.status === active;
  });

  const critical = alerts.filter(a => a.level === "critical" && a.status !== "resolved").length;
  const warning  = alerts.filter(a => a.level === "warning"  && a.status !== "resolved").length;
  const resolved = alerts.filter(a => a.status === "resolved").length;
  const ackCount = alerts.filter(a => a.status === "ack").length;

  const handleAction = async (id, currentStatus) => {
    try {
      if (currentStatus === "ongoing") {
        const result = await acknowledgeAlertService(id);
        showToast(result.message, "success");
        setAlerts(prev => prev.map(a => a.id === id ? { ...a, status: "ack" } : a));
      } else {
        const result = await resolveAlertService(id);
        showToast(result.message, "success");
        setAlerts(prev => prev.map(a => a.id === id ? { ...a, status: "resolved" } : a));
      }
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  return (
    <DashboardLayout>

      {deviceFilter && (
        <div className="device-filter-banner">
          <FiAlertTriangle />
          Alertes filtrées pour : <strong>{deviceFilter}</strong>
          <button className="clear-filter" onClick={clearDeviceFilter}>
            <FiX /> Effacer le filtre
          </button>
        </div>
      )}

      {/* RÉSUMÉ */}
      <div className="alerts-summary">
        <div className="summary-card sc-crit">
          <span className="sc-label">Critiques</span>
          <span className="sc-value">{critical}</span>
          <span className="sc-sub">En cours</span>
        </div>
        <div className="summary-card sc-warn">
          <span className="sc-label">Avertissements</span>
          <span className="sc-value">{warning}</span>
          <span className="sc-sub">Dont {ackCount} reconnu{ackCount > 1 ? "s" : ""}</span>
        </div>
        <div className="summary-card sc-ok">
          <span className="sc-label">Résolus</span>
          <span className="sc-value">{resolved}</span>
          <span className="sc-sub">Dernières 24h</span>
        </div>
      </div>

      {/* FILTRES */}
      <div className="alerts-filters">
        {filters.map(f => (
          <button
            key={f.key}
            className={`filter-btn ${active === f.key ? "filter-active-" + f.key : ""}`}
            onClick={() => setActive(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* LISTE */}
      {loading ? (
        <div className="alert-empty">Chargement des alertes...</div>
      ) : (
        <div className="alert-list">
          {filtered.length === 0 && (
            <div className="alert-empty">Aucune alerte pour ce filtre</div>
          )}
          {filtered.map(alert => (
            <div key={alert.id} className={`alert-row level-${alert.level}`}>

              <div className={`alert-icon icon-${alert.level}`}>
                {iconMap[alert.level] || <FiAlertTriangle />}
              </div>

              <div className="alert-body">
                <span className="alert-title">{alert.title} — {alert.device}</span>
                <div className="alert-meta">
                  <span>{alert.time}</span>
                  <span>·</span>
                  <span>{alert.detail}</span>
                </div>
              </div>

              <span className={`status-badge status-${alert.status}`}>
                {statusLabel[alert.status]}
              </span>

              {actionLabel[alert.status] ? (
                <button
                  className="action-btn"
                  onClick={() => handleAction(alert.id, alert.status)}
                >
                  {actionLabel[alert.status]}
                </button>
              ) : (
                <span className="action-placeholder" />
              )}

            </div>
          ))}
        </div>
      )}

      <Toast toast={toast} />
    </DashboardLayout>
  );
}