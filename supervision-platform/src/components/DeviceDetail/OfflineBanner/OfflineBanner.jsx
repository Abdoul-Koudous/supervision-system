import { FiWifiOff } from "react-icons/fi";
import "./OfflineBanner.scss";

export default function OfflineBanner({ lastSeen }) {
  return (
    <div className="offline-banner">
      <FiWifiOff />
      <div className="ob-content">
        <span className="ob-title">Équipement hors ligne</span>
        <span className="ob-sub">
          Dernière communication : {lastSeen} — les données affichées sont les dernières valeurs connues.
        </span>
      </div>
    </div>
  );
}