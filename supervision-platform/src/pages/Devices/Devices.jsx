import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout/DashboardLayout";
import {
  FiExternalLink, FiServer, FiWifi,
  FiMonitor, FiTerminal, FiRefreshCw, FiAlertTriangle,
} from "react-icons/fi";
import { getDevicesService } from "../../api/services/devicesService";
import useDeviceMetrics from "../../hooks/useDeviceMetrics";
import useToast from "../../hooks/useToast";
import Toast from "../../components/Toast/Toast";
import "./Devices.scss";

const iconMap = {
  Serveur: { icon: <FiServer />,  cls: "d-server" },
  Routeur: { icon: <FiWifi />,    cls: "d-router" },
  Switch:  { icon: <FiWifi />,    cls: "d-switch" },
  Poste:   { icon: <FiMonitor />, cls: "d-pc"     },
};

const filters = [
  { key: "all",     label: "Tous"       },
  { key: "Serveur", label: "Serveurs"   },
  { key: "Routeur", label: "Routeurs"   },
  { key: "Switch",  label: "Switchs"    },
  { key: "Poste",   label: "Postes"     },
  { key: "offline", label: "Hors ligne" },
];

function getClass(value) {
  if (value >= 90) return "m-crit";
  if (value >= 70) return "m-warn";
  return "m-good";
}

function getFill(value) {
  if (value >= 90) return "fill-crit";
  if (value >= 70) return "fill-warn";
  return "fill-good";
}

function MetricBar({ label, value, offline, loading }) {
  if (offline) return (
    <div className="metric">
      <span className="m-label">{label}</span>
      <span className="m-val m-muted">—</span>
      <div className="m-bar" />
    </div>
  );
  if (loading) return (
    <div className="metric">
      <span className="m-label">{label}</span>
      <span className="m-val m-muted">...</span>
      <div className="m-bar" />
    </div>
  );
  return (
    <div className="metric">
      <span className="m-label">{label}</span>
      <span className={`m-val ${getClass(value)}`}>{value}%</span>
      <div className="m-bar">
        <div className={`m-fill ${getFill(value)}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function DeviceCard({ device, navigate, notify }) {
  const isOffline = device.status === "offline";
  const { icon, cls }        = iconMap[device.type] || iconMap["Serveur"];
  const { metrics, loading } = useDeviceMetrics(isOffline ? null : device.id);
  const hasCritical          = metrics.cpu >= 80 || metrics.ram >= 80 || metrics.disk >= 80;

  return (
    <div className={`device-card ${isOffline ? "is-offline" : ""}`}>

      <div className="card-top">
        <div className={`d-icon ${cls}`}>{icon}</div>
        <div className="d-info">
          <div className="d-name">{device.name}</div>
          <div className="d-ip">{device.ip}</div>
        </div>
        <span className={`d-badge ${
  isOffline ? "badge-offline" :
  device.status === "unknown" ? "badge-unknown" : "badge-online"
}`}>
  {isOffline ? "Offline" : device.status === "unknown" ? "Inconnu" : "Online"}
</span>
      </div>

      <div className="card-metrics">
        <MetricBar label="CPU"    value={metrics.cpu}  offline={isOffline} loading={loading} />
        <MetricBar label="RAM"    value={metrics.ram}  offline={isOffline} loading={loading} />
        <MetricBar label="Disque" value={metrics.disk} offline={isOffline} loading={loading} />
      </div>

      <div className="card-actions">
        <button
          className="ca-btn ca-primary"
          onClick={() => navigate(`/devices/${device.id}`)}
        >
          <FiExternalLink /> Voir détails
        </button>
        <button
          className="ca-btn"
          disabled={isOffline}
          onClick={() => notify(`WebSSH → ${device.name}`)}
        >
          <FiTerminal /> WebSSH
        </button>
        <button
          className="ca-btn"
          onClick={() => notify(`Redémarrage → ${device.name}`)}
        >
          <FiRefreshCw /> Redémarrer
        </button>
        <button
          className={`ca-btn ${isOffline || hasCritical ? "ca-danger" : ""}`}
          onClick={() => navigate(`/alerts?device=${device.name}`)}
        >
          <FiAlertTriangle /> Alertes
        </button>
      </div>

    </div>
  );
}

export default function Devices() {
  const [activeFilter, setActiveFilter] = useState("all");
  const [devices, setDevices]           = useState([]);
  const [loading, setLoading]           = useState(true);
  const { toast, showToast }            = useToast();
  const navigate                        = useNavigate();

  useEffect(() => {
    const fetchDevices = async () => {
      try {
        const result = await getDevicesService();
        setDevices(result.data);
      } catch (err) {
        showToast(err.message, "error");
      } finally {
        setLoading(false);
      }
    };
    fetchDevices();
  }, []);

  const filtered = devices.filter(d => {
    if (activeFilter === "all")     return true;
    if (activeFilter === "offline") return d.status === "offline";
    return d.type === activeFilter;
  });

  const total    = devices.length;
  const online   = devices.filter(d => d.status === "online").length;
  const offline  = devices.filter(d => d.status === "offline").length;
  const critical = devices.filter(d => d.cpu >= 90 || d.ram >= 90 || d.disk >= 90).length;

  const notify = (msg) => showToast(msg, "info");

  return (
    <DashboardLayout>

      {/* RÉSUMÉ */}
      <div className="devices-summary">
        <div className="ds-card">
          <span className="ds-label">Total</span>
          <span className="ds-value">{total}</span>
        </div>
        <div className="ds-card ds-online">
          <span className="ds-label">En ligne</span>
          <span className="ds-value">{online}</span>
        </div>
        <div className="ds-card ds-offline">
          <span className="ds-label">Hors ligne</span>
          <span className="ds-value">{offline}</span>
        </div>
        <div className="ds-card ds-critical">
          <span className="ds-label">Critiques</span>
          <span className="ds-value">{critical}</span>
        </div>
      </div>

      {/* FILTRES */}
      <div className="devices-filters">
        {filters.map(f => (
          <button
            key={f.key}
            className={`df-btn ${activeFilter === f.key ? "df-active" : ""}`}
            onClick={() => setActiveFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* GRILLE */}
      {loading ? (
        <div className="devices-empty">Chargement des équipements...</div>
      ) : (
        <div className="devices-grid">
          {filtered.map(device => (
            <DeviceCard
              key={device.id}
              device={device}
              navigate={navigate}
              notify={notify}
            />
          ))}
        </div>
      )}

      <Toast toast={toast} />
    </DashboardLayout>
  );
}