import { FiAlertTriangle, FiAlertCircle, FiCheckCircle } from "react-icons/fi";
import "./AlertBanner.scss";

export default function AlertBanner({ alertCount, cpuCritical, ramCritical, diskCritical, networkCritical }) {
  
  const criticalCount = [cpuCritical, ramCritical, diskCritical, networkCritical]
    .filter(Boolean).length;

  const criticalLabels = [
    cpuCritical && "CPU",
    ramCritical && "RAM",
    diskCritical && "DISK",
    networkCritical && "Réseau",
  ].filter(Boolean).join(" · ");

  if (criticalCount === 0) return (
    <div className="alert-banner stable">
      <FiCheckCircle />
      <div className="banner-content">
        <p className="banner-title">Tous les systèmes sont opérationnels</p>
        <p className="banner-sub">Aucune anomalie détectée</p>
      </div>
      <span className="badge stable">Stable</span>
    </div>
  );

  if (criticalCount === 1) return (
    <div className="alert-banner warning">
      <FiAlertCircle />
      <div className="banner-content">
        <p className="banner-title">Avertissement système</p>
        <p className="banner-sub">{criticalLabels} approche du seuil critique</p>
      </div>
      <span className="badge warning">1 alerte</span>
    </div>
  );

  return (
    <div className="alert-banner critical">
      <FiAlertTriangle />
      <div className="banner-content">
        <p className="banner-title">Système en état critique</p>
        <p className="banner-sub">{criticalLabels} dépassent les seuils</p>
      </div>
      <span className="badge critical">{criticalCount} alertes</span>
    </div>
  );
}