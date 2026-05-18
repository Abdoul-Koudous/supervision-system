import { useState } from "react";
import {
  FiRefreshCw, FiTerminal, FiMonitor, FiFileText, FiRadio
} from "react-icons/fi";
import "./QuickActions.scss";

const actions = [
  { id: 1, label: "Redémarrer service", desc: "Relancer un service arrêté",    icon: <FiRefreshCw />, color: "red",    toast: "Redémarrage du service lancé..." },
  { id: 2, label: "Ouvrir WebSSH",      desc: "Terminal Linux distant",        icon: <FiTerminal />,  color: "blue",   toast: "Ouverture WebSSH..." },
  { id: 3, label: "Bureau à distance",  desc: "RDP vers machine Windows",      icon: <FiMonitor />,   color: "purple", toast: "Connexion Bureau à distance..." },
  { id: 4, label: "Générer rapport",    desc: "Rapport PDF hebdomadaire",      icon: <FiFileText />,  color: "green",  toast: "Génération du rapport PDF..." },
  { id: 5, label: "Scanner réseau",     desc: "Détecter les équipements",      icon: <FiRadio />,     color: "amber",  toast: "Scan réseau lancé..." },
];

export default function QuickActions() {
  const [toast, setToast] = useState(null);

  const handleClick = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 2500);
  };

  return (
    <div className="quick-actions-wrap">
      <div className="qa-header">
        <span className="qa-title">Actions rapides</span>
      </div>

      <div className="qa-grid">
        {actions.map(action => (
          <button
            key={action.id}
            className="qa-btn"
            onClick={() => handleClick(action.toast)}
          >
            <div className={`qa-icon icon-${action.color}`}>
              {action.icon}
            </div>
            <div className="qa-text">
              <span className="qa-label">{action.label}</span>
              <span className="qa-desc">{action.desc}</span>
            </div>
          </button>
        ))}
      </div>

      {toast && (
        <div className="qa-toast">
          {toast}
        </div>
      )}
    </div>
  );
}