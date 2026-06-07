import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FiBell } from "react-icons/fi";
import { deviceDetailData } from "../../data/deviceDetailData";
import { getSettingsService } from "../../api/services/settingsService";
import { getAlertsService } from "../../api/services/alertsService";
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
  "/logs": "Logs",
};

function getTitle(pathname) {
  if (pageTitles[pathname]) return pageTitles[pathname];
  const deviceMatch = pathname.match(/^\/devices\/(\d+)$/);
  if (deviceMatch) {
    const id = parseInt(deviceMatch[1]);
    const device = deviceDetailData[id];
    return device ? device.name : "Équipement";
  }
  return "NET-CTRL";
}

function getBreadcrumb(pathname, platformName, companyName) {
  const deviceMatch = pathname.match(/^\/devices\/(\d+)$/);
  if (deviceMatch) return "Équipements → Détail";

  const crumbs = {
    "/alerts":   "Supervision · Alertes",
    "/devices":  "Supervision · Équipements",
    "/reports":  "Supervision · Rapports",
    "/remote":   "Supervision · Télégestion",
    "/logs":   "Supervision · Logs",
    "/profile":  "Compte · Profil",
    "/settings": "Compte · Paramètres",
  };

  return crumbs[pathname] || `${platformName} · ${companyName}`;
}

export default function Navbar() {
  const [time, setTime]                 = useState(new Date());
  const [platformName, setPlatform]     = useState("NET-CTRL");
  const [companyName, setCompany]       = useState("Supervision réseau");
  const [activeAlerts, setActiveAlerts] = useState(0);
  const location                        = useLocation();
  const navigate                        = useNavigate();

  const pageTitle  = getTitle(location.pathname);
  const breadcrumb = getBreadcrumb(location.pathname, platformName, companyName);

  // ── Horloge ──────────────────────────────────────────────────────
  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // ── Settings (platform + company) ───────────────────────────────
  useEffect(() => {
    getSettingsService()
      .then(({ data }) => {
        if (data.platform_name) setPlatform(data.platform_name);
        if (data.company_name)  setCompany(data.company_name);
      })
      .catch(() => {});
  }, []);

  // ── Alertes actives depuis l'API ─────────────────────────────────
  useEffect(() => {
    getAlertsService()
      .then(({ data }) => {
        const count = data.filter(a => a.status !== "resolved").length;
        setActiveAlerts(count);
      })
      .catch(() => setActiveAlerts(0));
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