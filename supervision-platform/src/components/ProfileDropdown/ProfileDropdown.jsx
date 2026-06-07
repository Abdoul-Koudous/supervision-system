import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiUser, FiBell, FiSettings, FiMoon,
  FiList, FiShield, FiLogOut, FiChevronDown,
} from "react-icons/fi";
import { logoutService } from "../../api/services/authService";
import { getAlertsService } from "../../api/services/alertsService";
import useToast from "../../hooks/useToast";
import Toast from "../../components/Toast/Toast";
import "./ProfileDropdown.scss";

function Avatar({ src, name, size = 34 }) {
  const initials = name
    .split(" ")
    .map(n => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="avatar" style={{ width: size, height: size }}>
      {src ? <img src={src} alt={name} /> : <span>{initials}</span>}
    </div>
  );
}

export default function ProfileDropdown() {
  const [open, setOpen]           = useState(false);
  const [activeAlerts, setActiveAlerts] = useState(0);
  const ref                       = useRef(null);
  const navigate                  = useNavigate();
  const { toast, showToast }      = useToast();

  const user = (() => {
    const stored = localStorage.getItem("netctrl_user");
    return stored ? JSON.parse(stored) : {
      name:   "Utilisateur",
      email:  "",
      role:   "Administrateur",
      avatar: null,
    };
  })();

  const firstName = user.name?.split(" ")[0] || "Utilisateur";

  // ── Charger le nombre d'alertes actives depuis l'API ────────────
  useEffect(() => {
    getAlertsService()
      .then(({ data }) => {
        const count = data.filter(a => a.status !== "resolved").length;
        setActiveAlerts(count);
      })
      .catch(() => setActiveAlerts(0));
  }, []);

  // ── Fermer au clic extérieur ─────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleNav = (path, sectionId = null) => {
    setOpen(false);
    navigate(path);
    if (sectionId) {
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  };

  const handleLogout = () => {
    const result = logoutService();
    showToast(result.message, "success");
    setTimeout(() => {
      setOpen(false);
      navigate("/login");
    }, 600);
  };

  return (
    <div className="nav-profile" ref={ref}>

      {/* BOUTON */}
      <button className="nav-avatar-btn" onClick={() => setOpen(o => !o)}>
        <Avatar src={user.avatar} name={user.name} size={34} />
        <div className="avatar-info">
          <div className="avatar-name">{firstName}</div>
          <div className="avatar-email">{user.email}</div>
        </div>
        <FiChevronDown className={`chevron ${open ? "chevron-open" : ""}`} />
      </button>

      {/* DROPDOWN */}
      {open && (
        <div className="dd-menu">

          {/* HEADER */}
          <div className="dd-header">
            <Avatar src={user.avatar} name={user.name} size={40} />
            <div>
              <div className="dd-name">{user.name}</div>
              <div className="dd-email">{user.email}</div>
              <span className="dd-role">{user.role}</span>
            </div>
          </div>

          {/* SECTION 1 */}
          <div className="dd-section">
            <button className="dd-item" onClick={() => handleNav("/profile")}>
              <FiUser className="dd-icon" />
              <span className="dd-label">Mon profil</span>
            </button>
            <button className="dd-item" onClick={() => handleNav("/alerts")}>
              <FiBell className="dd-icon" />
              <span className="dd-label">Notifications</span>
              {activeAlerts > 0 && <span className="dd-badge">{activeAlerts}</span>}
            </button>
            <button className="dd-item" onClick={() => setOpen(false)}>
              <FiMoon className="dd-icon" />
              <span className="dd-label">Thème</span>
            </button>
          </div>

          <div className="dd-sep" />

          {/* SECTION 2 */}
          <div className="dd-section">
            <button className="dd-item" onClick={() => handleNav("/profile", "info")}>
              <FiUser className="dd-icon" />
              <span className="dd-label">Informations personnelles</span>
            </button>
            <button className="dd-item" onClick={() => handleNav("/profile", "security")}>
              <FiShield className="dd-icon" />
              <span className="dd-label">Sécurité</span>
            </button>
            <button className="dd-item" onClick={() => handleNav("/profile", "activity")}>
              <FiList className="dd-icon" />
              <span className="dd-label">Activité récente</span>
            </button>
            <button className="dd-item" onClick={() => handleNav("/profile", "preferences")}>
              <FiSettings className="dd-icon" />
              <span className="dd-label">Préférences</span>
            </button>
            <button className="dd-item" onClick={() => handleNav("/profile", "danger")}>
              <FiShield className="dd-icon" />
              <span className="dd-label">Zone de danger</span>
            </button>
          </div>

          <div className="dd-sep" />

          {/* DÉCONNEXION */}
          <div className="dd-section">
            <button className="dd-item dd-danger" onClick={handleLogout}>
              <FiLogOut className="dd-icon" />
              <span className="dd-label">Déconnexion</span>
            </button>
          </div>

        </div>
      )}

      <Toast toast={toast} />
    </div>
  );
}