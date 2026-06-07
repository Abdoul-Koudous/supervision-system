import { useState, useRef, useEffect } from "react";
import DashboardLayout from "../../layouts/DashboardLayout/DashboardLayout";
import {
  getMeService,
  updateProfileService,
  updatePasswordService,
  getPreferencesService,
  updatePreferencesService,
} from "../../api/services/authService";
import { getAlertsService } from "../../api/services/alertsService";
import { getReportsService } from "../../api/services/reportsService";
import { getDevicesService } from "../../api/services/devicesService";
import {
  FiBell,
  FiFileText,
  FiCheckCircle,
  FiTerminal,
  FiZap,
  FiEdit2,
  FiEye,
  FiEyeOff,
} from "react-icons/fi";
import "./Profile.scss";

const activityIconMap = {
  critical: { icon: <FiBell />, color: "red" },
  warning: { icon: <FiZap />, color: "amber" },
  info: { icon: <FiCheckCircle />, color: "green" },
  ssh: { icon: <FiTerminal />, color: "purple" },
  report: { icon: <FiFileText />, color: "blue" },
};

function Toggle({ checked, onChange }) {
  return (
    <div
      className={`toggle ${checked ? "toggle-on" : "toggle-off"}`}
      onClick={() => onChange(!checked)}
    >
      <div className="toggle-dot" />
    </div>
  );
}

function Avatar({ src, name, size = 72 }) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div className="hero-avatar" style={{ width: size, height: size }}>
      {src ? <img src={src} alt={name} /> : <span>{initials}</span>}
    </div>
  );
}

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [passwords, setPasswords] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [showPwd, setShowPwd] = useState(false);
  const [prefs, setPrefs] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [reports, setReports] = useState([]);
  const [devices, setDevices] = useState([]);
  const [toast, setToast] = useState(null);
  const fileRef = useRef(null);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  useEffect(() => {
    // Cache localStorage immédiat
    const cached = JSON.parse(localStorage.getItem("netctrl_user") || "null");
    if (cached) {
      setProfile({
        firstName: cached.first_name || cached.name || "",
        lastName: cached.last_name || "",
        email: cached.email,
        role: cached.role,
        avatar: null,
      });
      setLoading(false);
    }

    // Profil
    getMeService()
      .then(({ data }) => {
        setProfile({
          firstName: data.first_name || "",
          lastName: data.last_name || "",
          email: data.email,
          role: data.role,
          avatar: null,
        });
      })
      .catch(() => notify("Impossible de charger le profil"))
      .finally(() => setLoading(false));

    // Préférences
    getPreferencesService()
      .then(({ data }) => {
        setPrefs({
          emailNotif: !!data.email_notif,
          telegramNotif: !!data.telegram_notif,
          alertSound: !!data.alert_sound,
          autoReport: !!data.auto_report,
          criticalOnly: !!data.critical_only,
          browserNotif: !!data.browser_notif,
          darkMode: !!data.dark_mode,
        });
      })
      .catch(() => notify("Impossible de charger les préférences"));

    // Alertes
    getAlertsService()
      .then(({ data }) => setAlerts(data))
      .catch(() => notify("Impossible de charger les alertes"));

    // Rapports
    getReportsService()
      .then(({ data }) => setReports(data))
      .catch(() => notify("Impossible de charger les rapports"));

    // Devices (pour l'uptime)
    getDevicesService()
      .then(({ data }) => setDevices(data))
      .catch(() => notify("Impossible de charger les équipements"));
  }, []);

  const handleSaveProfile = async () => {
    try {
      await updateProfileService(
        profile.firstName,
        profile.lastName,
        profile.email,
      );
      notify("Profil sauvegardé ✓");
    } catch (err) {
      notify(err.message);
    }
  };
  const handleChangePassword = async () => {
    if (!passwords.current) return notify("Entrez votre mot de passe actuel");
    if (!passwords.next) return notify("Entrez le nouveau mot de passe");
    if (passwords.next !== passwords.confirm)
      return notify("Les mots de passe ne correspondent pas");
    if (passwords.next.length < 6)
      return notify("Mot de passe trop court (6 caractères min)");
    if (passwords.next === passwords.current)
      return notify("Le nouveau mot de passe doit être différent de l'ancien");

    try {
      await updatePasswordService(passwords.current, passwords.next);
      notify("Mot de passe changé avec succès ✓");
      setPasswords({ current: "", next: "", confirm: "" });
    } catch (err) {
      // Attrape le 401 du backend
      notify(
        err.response?.data?.error || err.message || "Erreur lors du changement",
      );
    }
  };

  const handleSavePrefs = async (newPrefs) => {
    try {
      await updatePreferencesService({
        email_notif: newPrefs.emailNotif ? 1 : 0,
        telegram_notif: newPrefs.telegramNotif ? 1 : 0,
        alert_sound: newPrefs.alertSound ? 1 : 0,
        auto_report: newPrefs.autoReport ? 1 : 0,
        critical_only: newPrefs.criticalOnly ? 1 : 0,
        browser_notif: newPrefs.browserNotif ? 1 : 0,
        dark_mode: newPrefs.darkMode ? 1 : 0,
      });
      notify("Préférences sauvegardées ✓");
    } catch (err) {
      notify(err.message);
    }
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setProfile((p) => ({ ...p, avatar: URL.createObjectURL(file) }));
    notify("Photo mise à jour ✓");
  };

  if (loading && !profile)
    return (
      <DashboardLayout>
        <p style={{ color: "var(--muted)", padding: 24 }}>Chargement...</p>
      </DashboardLayout>
    );

  // Stats hero — même logique que Dashboard
  const totalIncidents = alerts.filter((a) => a.status !== "resolved").length;
  const onlineDevices = devices.filter((d) => d.status === "online").length;
  const totalDevices = devices.length;
  const uptime =
    totalDevices > 0
      ? ((onlineDevices / totalDevices) * 100).toFixed(1) + "%"
      : "—";

  // Activité : alertes + rapports mélangés
  const activityItems = [
    ...alerts.map((a) => ({
      id: `alert-${a.id}`,
      type: a.level,
      title: `${a.title} — ${a.device}`,
      time: a.time,
    })),
    ...reports.map((r) => ({
      id: `report-${r.id}`,
      type: "report",
      title: r.title,
      time: new Date(r.created_at).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    })),
  ].slice(0, 8);

  return (
    <DashboardLayout>
      {/* HERO */}
      <div className="profile-hero">
        <div className="hero-avatar-wrap">
          <Avatar
            src={profile.avatar}
            name={`${profile.firstName} ${profile.lastName}`}
          />
          <button
            className="avatar-upload-btn"
            onClick={() => fileRef.current.click()}
          >
            <FiEdit2 />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handleAvatarUpload}
          />
        </div>

        <div className="hero-info">
          <div className="hero-name">
            {profile.firstName} {profile.lastName}
          </div>
          <div className="hero-email">{profile.email}</div>
          <span className="hero-role">{profile.role}</span>
        </div>

        <div className="hero-stats">
          <div className="hero-stat">
            <span className="hs-value">{reports.length}</span>
            <span className="hs-label">Rapports</span>
          </div>
          <div className="hero-stat">
            <span className="hs-value hs-crit">{totalIncidents}</span>
            <span className="hs-label">Incidents</span>
          </div>
          <div className="hero-stat">
            <span className="hs-value hs-good">{uptime}</span>
            <span className="hs-label">Uptime</span>
          </div>
        </div>
      </div>

      {/* INFOS + SÉCURITÉ */}
      <div className="profile-two-col">
        <div className="profile-card" id="info">
          <div className="pc-title">Informations personnelles</div>
          <div className="pc-sub">Modifiez vos informations de profil</div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Prénom</label>
              <input
                className="form-input"
                value={profile.firstName}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, firstName: e.target.value }))
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label">Nom</label>
              <input
                className="form-input"
                value={profile.lastName}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, lastName: e.target.value }))
                }
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              className="form-input"
              value={profile.email}
              onChange={(e) =>
                setProfile((p) => ({ ...p, email: e.target.value }))
              }
            />
          </div>
          <div className="form-group">
            <label className="form-label">Rôle</label>
            <input className="form-input" value={profile.role} disabled />
          </div>
          <button className="btn-primary" onClick={handleSaveProfile}>
            Sauvegarder
          </button>
        </div>

        <div className="profile-card" id="security">
          <div className="pc-title">Sécurité</div>
          <div className="pc-sub">Modifiez votre mot de passe</div>
          <div className="form-group">
            <label className="form-label">Mot de passe actuel</label>
            <div className="input-wrap">
              <input
                className="form-input"
                type={showPwd ? "text" : "password"}
                placeholder="••••••••"
                value={passwords.current}
                onChange={(e) =>
                  setPasswords((p) => ({ ...p, current: e.target.value }))
                }
              />
              <button className="eye-btn" onClick={() => setShowPwd((s) => !s)}>
                {showPwd ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Nouveau mot de passe</label>
            <input
              className="form-input"
              type="password"
              placeholder="••••••••"
              value={passwords.next}
              onChange={(e) =>
                setPasswords((p) => ({ ...p, next: e.target.value }))
              }
            />
          </div>
          <div className="form-group">
            <label className="form-label">Confirmer le mot de passe</label>
            <input
              className="form-input"
              type="password"
              placeholder="••••••••"
              value={passwords.confirm}
              onChange={(e) =>
                setPasswords((p) => ({ ...p, confirm: e.target.value }))
              }
            />
          </div>
          <div className="btn-row">
            <button className="btn-primary" onClick={handleChangePassword}>
              Changer
            </button>
            <button
              className="btn-outline"
              onClick={() =>
                setPasswords({ current: "", next: "", confirm: "" })
              }
            >
              Annuler
            </button>
          </div>
        </div>
      </div>

      {/* ACTIVITÉ + PRÉFÉRENCES */}
      <div className="profile-two-col">
        <div className="profile-card" id="activity">
          <div className="pc-title">Activité récente</div>
          <div className="pc-sub">Vos dernières actions sur la plateforme</div>
          <div className="activity-list">
            {activityItems.map((act) => {
              const { icon, color } =
                activityIconMap[act.type] || activityIconMap.info;
              return (
                <div key={act.id} className="activity-row">
                  <div className={`act-icon act-icon--${color}`}>{icon}</div>
                  <div className="act-info">
                    <div className="act-title">{act.title}</div>
                    <div className="act-time">{act.time}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="profile-card" id="preferences">
          <div className="pc-title">Préférences</div>
          <div className="pc-sub">Personnalisez votre expérience</div>
          {!prefs ? (
            <p style={{ color: "var(--muted)", fontSize: 13 }}>Chargement...</p>
          ) : (
            <div className="pref-list">
              {[
                {
                  key: "emailNotif",
                  label: "Notifications email",
                  sub: "Recevoir les alertes par email",
                },
                {
                  key: "telegramNotif",
                  label: "Notifications Telegram",
                  sub: "Alertes critiques sur Telegram",
                },
                {
                  key: "alertSound",
                  label: "Sons d'alerte",
                  sub: "Jouer un son lors d'alertes critiques",
                },
                {
                  key: "autoReport",
                  label: "Rapport automatique",
                  sub: "Envoi hebdomadaire le lundi",
                },
                {
                  key: "darkMode",
                  label: "Mode sombre",
                  sub: "Interface en thème sombre",
                },
              ].map((pref) => (
                <div key={pref.key} className="pref-row">
                  <div className="pref-info">
                    <span className="pref-label">{pref.label}</span>
                    <span className="pref-sub">{pref.sub}</span>
                  </div>
                  <Toggle
                    checked={prefs[pref.key]}
                    onChange={(val) => {
                      const updated = { ...prefs, [pref.key]: val };
                      setPrefs(updated);
                      handleSavePrefs(updated);

                      // ← Appliquer le thème immédiatement
                      if (pref.key === "darkMode") {
                        if (val) {
                          document.body.classList.remove("light-mode");
                        } else {
                          document.body.classList.add("light-mode");
                        }
                      }
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* DANGER ZONE */}
      <div className="danger-zone" id="danger">
        <div className="dz-title">Zone de danger</div>
        <div className="dz-sub">
          Ces actions sont irréversibles. Procédez avec précaution.
        </div>
        <div className="dz-btns">
          <button
            className="btn-danger"
            onClick={async () => {
              const defaults = {
                emailNotif: true,
                telegramNotif: true,
                alertSound: false,
                autoReport: true,
                criticalOnly: false,
                browserNotif: false,
                darkMode: true,
              };
              setPrefs(defaults);
              await handleSavePrefs(defaults);
              notify("Préférences réinitialisées");
            }}
          >
            Réinitialiser les préférences
          </button>
          <button
            className="btn-danger"
            onClick={() => notify("Action désactivée en mode démo")}
          >
            Supprimer le compte
          </button>
        </div>
      </div>

      {toast && <div className="profile-toast">{toast}</div>}
    </DashboardLayout>
  );
}
