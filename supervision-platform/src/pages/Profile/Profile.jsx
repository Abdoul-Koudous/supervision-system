import { useState, useRef } from "react";
import DashboardLayout from "../../layouts/DashboardLayout/DashboardLayout";
import { profileData } from "../../data/profileData";
import { activityData } from "../../data/activityData";
import { reportsData } from "../../data/reportsData";
import { alertsData } from "../../data/alertsData";
import {
  FiBell, FiFileText, FiCheckCircle,
  FiTerminal, FiZap, FiEdit2, FiEye, FiEyeOff
} from "react-icons/fi";
import "./Profile.scss";

const activityIconMap = {
  alert:   { icon: <FiBell />,        color: "red"    },
  report:  { icon: <FiFileText />,    color: "blue"   },
  success: { icon: <FiCheckCircle />, color: "green"  },
  ssh:     { icon: <FiTerminal />,    color: "purple" },
  action:  { icon: <FiZap />,         color: "amber"  },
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
  const initials = name.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="hero-avatar" style={{ width: size, height: size }}>
      {src ? <img src={src} alt={name} /> : <span>{initials}</span>}
    </div>
  );
}

export default function Profile() {
  const [profile, setProfile] = useState({
    firstName: profileData.firstName,
    lastName:  profileData.name.split(" ").slice(1).join(" "),
    email:     profileData.email,
    role:      profileData.role,
    avatar:    profileData.avatar,
  });

  const [passwords, setPasswords] = useState({
    current: "", next: "", confirm: ""
  });
  const [showPwd, setShowPwd] = useState(false);

  const [prefs, setPrefs] = useState({
    emailNotif:    true,
    telegramNotif: true,
    alertSound:    false,
    autoReport:    true,
    darkMode:      true,
  });

  const [toast, setToast] = useState(null);
  const fileRef = useRef(null);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setProfile(p => ({ ...p, avatar: url }));
    notify("Photo de profil mise à jour ✓");
  };

  const handleSaveProfile = () => notify("Profil sauvegardé ✓");

  const handleChangePassword = () => {
    if (!passwords.current) return notify("Entrez votre mot de passe actuel");
    if (passwords.next !== passwords.confirm) return notify("Les mots de passe ne correspondent pas");
    if (passwords.next.length < 6) return notify("Mot de passe trop court (6 caractères min)");
    notify("Mot de passe changé avec succès ✓");
    setPasswords({ current: "", next: "", confirm: "" });
  };

  const totalReports   = reportsData.length;
  const totalIncidents = alertsData.length;

  return (
    <DashboardLayout>

      {/* HERO */}
      <div className="profile-hero">
        <div className="hero-avatar-wrap">
          <Avatar src={profile.avatar} name={`${profile.firstName} ${profile.lastName}`} />
          <button className="avatar-upload-btn" onClick={() => fileRef.current.click()}>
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
          <div className="hero-name">{profile.firstName} {profile.lastName}</div>
          <div className="hero-email">{profile.email}</div>
          <span className="hero-role">{profile.role}</span>
        </div>

        <div className="hero-stats">
          <div className="hero-stat">
            <span className="hs-value">{totalReports}</span>
            <span className="hs-label">Rapports</span>
          </div>
          <div className="hero-stat">
            <span className="hs-value hs-crit">{totalIncidents}</span>
            <span className="hs-label">Incidents</span>
          </div>
          <div className="hero-stat">
            <span className="hs-value hs-good">99%</span>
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
              <input className="form-input" value={profile.firstName}
                onChange={e => setProfile(p => ({ ...p, firstName: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Nom</label>
              <input className="form-input" value={profile.lastName}
                onChange={e => setProfile(p => ({ ...p, lastName: e.target.value }))} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" value={profile.email}
              onChange={e => setProfile(p => ({ ...p, email: e.target.value }))} />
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
                onChange={e => setPasswords(p => ({ ...p, current: e.target.value }))}
              />
              <button className="eye-btn" onClick={() => setShowPwd(s => !s)}>
                {showPwd ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Nouveau mot de passe</label>
            <input className="form-input" type="password" placeholder="••••••••"
              value={passwords.next}
              onChange={e => setPasswords(p => ({ ...p, next: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Confirmer le mot de passe</label>
            <input className="form-input" type="password" placeholder="••••••••"
              value={passwords.confirm}
              onChange={e => setPasswords(p => ({ ...p, confirm: e.target.value }))} />
          </div>
          <div className="btn-row">
            <button className="btn-primary" onClick={handleChangePassword}>Changer</button>
            <button className="btn-outline"
              onClick={() => setPasswords({ current: "", next: "", confirm: "" })}>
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
            {activityData.map(act => {
              const { icon, color } = activityIconMap[act.type] || activityIconMap.action;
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
          <div className="pref-list">
            {[
              { key: "emailNotif",    label: "Notifications email",    sub: "Recevoir les alertes par email"        },
              { key: "telegramNotif", label: "Notifications Telegram", sub: "Alertes critiques sur Telegram"        },
              { key: "alertSound",    label: "Sons d'alerte",          sub: "Jouer un son lors d'alertes critiques" },
              { key: "autoReport",    label: "Rapport automatique",    sub: "Envoi hebdomadaire le lundi"           },
              { key: "darkMode",      label: "Mode sombre",            sub: "Interface en thème sombre"             },
            ].map(pref => (
              <div key={pref.key} className="pref-row">
                <div className="pref-info">
                  <span className="pref-label">{pref.label}</span>
                  <span className="pref-sub">{pref.sub}</span>
                </div>
                <Toggle
                  checked={prefs[pref.key]}
                  onChange={val => setPrefs(p => ({ ...p, [pref.key]: val }))}
                />
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* DANGER ZONE */}
      <div className="danger-zone" id="danger">
        <div className="dz-title">Zone de danger</div>
        <div className="dz-sub">Ces actions sont irréversibles. Procédez avec précaution.</div>
        <div className="dz-btns">
          <button className="btn-danger" onClick={() => {
            setPrefs({ emailNotif: true, telegramNotif: true, alertSound: false, autoReport: true, darkMode: true });
            notify("Préférences réinitialisées");
          }}>
            Réinitialiser les préférences
          </button>
          <button className="btn-danger" onClick={() => notify("Action désactivée en mode démo")}>
            Supprimer le compte
          </button>
        </div>
      </div>

      {toast && <div className="profile-toast">{toast}</div>}

    </DashboardLayout>
  );
}