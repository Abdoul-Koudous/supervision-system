import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { FiBell } from "react-icons/fi";
import { alertsData } from "../../data/alertsData";
import { deviceDetailData } from "../../data/deviceDetailData";
import "./Navbar.scss";
import ProfileDropdown from "../ProfileDropdown/ProfileDropdown";

const pageTitles = {
  "/":         "Tableau de bord",
  "/alerts":   "Alertes",
  "/devices":  "Équipements",
  "/reports":  "Rapports",
  "/remote":   "Télégestion",
  "/profile":  "Profil",
  "/settings": "Paramètres",
};

function getTitle(pathname) {
  // route exacte
  if (pageTitles[pathname]) return pageTitles[pathname];

  // /devices/:id
  const deviceMatch = pathname.match(/^\/devices\/(\d+)$/);
  if (deviceMatch) {
    const id = parseInt(deviceMatch[1]);
    const device = deviceDetailData[id];
    return device ? device.name : "Équipement";
  }

  return "NET-CTRL";
}

function getBreadcrumb(pathname) {
  const deviceMatch = pathname.match(/^\/devices\/(\d+)$/);
  if (deviceMatch) return "Équipements → Détail";

  const crumbs = {
    "/alerts":   "Supervision · Alertes",
    "/devices":  "Supervision · Équipements",
    "/reports":  "Supervision · Rapports",
    "/remote":   "Supervision · Télégestion",
    "/profile":  "Compte · Profil",
    "/settings": "Compte · Paramètres",
  };

  return crumbs[pathname] || "NET-CTRL · Supervision réseau";
}

export default function Navbar() {
  const [time, setTime]  = useState(new Date());
  const location         = useLocation();
  const navigate         = useNavigate();

  const activeAlerts = alertsData.filter(a => a.status !== "resolved").length;
  const pageTitle    = getTitle(location.pathname);
  const breadcrumb   = getBreadcrumb(location.pathname);

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const timeStr = time.toLocaleTimeString("fr-FR");

  return (
    <div className="navbar">
      <div className="nav-left">
        <span className="nav-page-title">{pageTitle}</span>
        <span className="nav-breadcrumb">{breadcrumb}</span>
      </div>

      <div className="nav-right">
        <div className="nav-status">
          <span className="nav-dot" />
          Zabbix connecté
        </div>
        <div className="nav-divider" />
        <span className="nav-time">{timeStr}</span>
        <div className="nav-divider" />
        <button
          className="nav-alert-btn"
          onClick={() => navigate("/alerts")}
          title="Voir les alertes"
        >
          <FiBell />
          {activeAlerts > 0 && (
            <span className="nav-badge">{activeAlerts}</span>
          )}
        </button>
        <ProfileDropdown />
      </div>
    </div>
  );
}