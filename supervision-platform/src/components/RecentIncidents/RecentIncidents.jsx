import { useState, useEffect } from "react";
import {
  FiAlertTriangle,
  FiWifiOff,
  FiDatabase,
  FiCpu,
  FiActivity,
} from "react-icons/fi";
import { getAlertsService } from "../../api/services/alertsService";
import "./RecentIncidents.scss";

const iconMap = {
  critical: <FiAlertTriangle />,
  warning: <FiAlertTriangle />,
  info: <FiActivity />,
};

const statusLabel = { ongoing: "En cours", ack: "Reconnu", resolved: "Résolu" };

export default function RecentIncidents() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchIncidents = async () => {
      try {
        const result = await getAlertsService();
        // Prendre les 5 derniers
        setIncidents(result.data.slice(0, 5));
      } catch (err) {
        console.error("Erreur RecentIncidents :", err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchIncidents();

    // Rafraîchir toutes les 30 secondes
    const interval = setInterval(fetchIncidents, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <div className="incidents-wrap">Chargement...</div>;

  return (
    <div className="incidents-wrap">
      <div className="incidents-header">
        <span className="incidents-title">Incidents récents</span>
        <span className="incidents-count">5 derniers incidents</span>
      </div>

      <div className="incident-list">
        {incidents.length === 0 && (
          <div className="incident-empty">Aucun incident récent</div>
        )}
        {incidents.map((incident) => (
          <div key={incident.id} className="incident-row">
            <div
              className={`incident-icon level-${incident.level}`}
              style={{ marginRight: "10px" }}
            >
              {iconMap[incident.level] || <FiAlertTriangle />}
            </div>

            <div className="incident-body" style={{ marginLeft: "20px" }}>
              <span className="incident-title">
                {incident.title} — {incident.device}
              </span>
              <div className="incident-meta">
                <span>{incident.time}</span>
                <span>·</span>
                <span>{incident.detail}</span>
              </div>
            </div>

            <span className={`status-badge status-${incident.status}`}>
              {statusLabel[incident.status]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
