import { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import {
  FiGrid, FiBell, FiServer, FiFileText, FiTerminal, FiSettings, FiUser, 
} from "react-icons/fi";
import { getSettingsService } from "../../api/services/settingsService";
import "./Sidebar.scss";

const links = [
  { to: "/",        label: "Tableau de bord", icon: <FiGrid />     },
  { to: "/alerts",  label: "Alertes",          icon: <FiBell />     },
  { to: "/devices", label: "Équipements",      icon: <FiServer />   },
  { to: "/reports", label: "Rapports",         icon: <FiFileText /> },
  { to: "/remote",  label: "Télégestion",      icon: <FiTerminal /> },
  { to: "/logs",  label: "logs",      icon: <FiFileText  /> },
];

const bottomLinks = [
  { to: "/settings", label: "Paramètres", icon: <FiSettings /> },
  { to: "/profile",  label: "Profil",     icon: <FiUser />     },
];

export default function Sidebar() {
  const [platformName, setPlatformName] = useState("NET-CTRL");

  useEffect(() => {
    getSettingsService()
      .then(({ data }) => {
        if (data.platform_name) setPlatformName(data.platform_name);
      })
      .catch(() => {}); // garde "NET-CTRL" par défaut
  }, []);

  return (
    <aside className="sidebar">
      <div className="logo">{platformName}</div>

      <nav className="nav-main">
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === "/"}
            className={({ isActive }) => isActive ? "active" : ""}
          >
            <span className="nav-icon">{link.icon}</span>
            <span className="nav-label">{link.label}</span>
          </NavLink>
        ))}
      </nav>

      <nav className="nav-bottom">
        {bottomLinks.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => isActive ? "active" : ""}
          >
            <span className="nav-icon">{link.icon}</span>
            <span className="nav-label">{link.label}</span>
          </NavLink>
        ))}
      </nav>

    </aside>
  );
}