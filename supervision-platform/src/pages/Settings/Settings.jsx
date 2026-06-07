import { useState, useEffect } from "react";
import DashboardLayout from "../../layouts/DashboardLayout/DashboardLayout";
import {
  getPreferencesService,
  updatePreferencesService,
} from "../../api/services/authService";
import {
  getSettingsService,
  saveGeneralService,
  saveThresholdsService,
  saveZabbixService,
  saveReportsService,
} from "../../api/services/settingsService";
import "./Settings.scss";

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

const tabs = [
  { key: "general", label: "Général" },
  { key: "thresholds", label: "Alertes & Seuils" },
  { key: "notifications", label: "Notifications" },
  { key: "zabbix", label: "Zabbix" },
  { key: "reports", label: "Email & Rapports" },
];

export default function Settings() {
  const [tab, setTab] = useState("general");
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  // ── États ────────────────────────────────────────────────────────
  const [general, setGeneral] = useState({
    platformName: "NET-CTRL",
    companyName: "IFRI-UAC",
    language: "fr",
    timezone: "Africa/Porto-Novo",
    refreshRate: "5",
  });

  const [thresholds, setThresholds] = useState({
    cpu: { warning: 70, critical: 85, catastrophic: 95 },
    ram: { warning: 75, critical: 85, catastrophic: 95 },
    disk: { warning: 80, critical: 90, catastrophic: 98 },
    network: { warning: 100, critical: 150, catastrophic: 200 },
  });

  const [zabbix, setZabbix] = useState({
    url: "http://192.168.1.10/zabbix",
    user: "Admin",
    password: "",
    interval: "30",
  });

  const [reports, setReports] = useState({
    emailTo: "",
    emailFrom: "",
    smtpPassword: "",
    telegramToken: "",
    telegramChatId: "",
    sendDay: "monday",
    sendTime: "08:00",
    autoSend: true,
  });

  // ── Notifications ────────────────────────────────────────────────
  const [notifs, setNotifs] = useState(null);
  const [notifsLoading, setNotifsLoading] = useState(true);
  const [fullPrefs, setFullPrefs] = useState(null);

  // ── Chargement initial depuis la BDD ────────────────────────────
  useEffect(() => {
    // Settings globaux
    getSettingsService()
      .then(({ data }) => {
        setGeneral({
          platformName: data.platform_name,
          companyName: data.company_name,
          language: data.language,
          timezone: data.timezone,
          refreshRate: String(data.refresh_rate),
        });
        setThresholds({
          cpu: {
            warning: data.cpu_warning,
            critical: data.cpu_critical,
            catastrophic: data.cpu_catastrophic,
          },
          ram: {
            warning: data.ram_warning,
            critical: data.ram_critical,
            catastrophic: data.ram_catastrophic,
          },
          disk: {
            warning: data.disk_warning,
            critical: data.disk_critical,
            catastrophic: data.disk_catastrophic,
          },
          network: {
            warning: data.network_warning,
            critical: data.network_critical,
            catastrophic: data.network_catastrophic,
          },
        });
        setZabbix({
          url: data.zabbix_url,
          user: data.zabbix_user,
          password: data.zabbix_password || "",
          interval: String(data.zabbix_interval),
        });
        setReports({
          emailTo: data.email_directeur || "",
          emailFrom: data.email_expediteur || "",
          smtpPassword: data.smtp_password || "",
          telegramToken: data.telegram_token || "",
          telegramChatId: data.telegram_chat_id || "",
          sendDay: data.send_day,
          sendTime: data.send_time,
          autoSend: !!data.auto_send,
        });
      })
      .catch(() => notify("Impossible de charger les paramètres"))
      .finally(() => setLoading(false));

    // Préférences notifications
    getPreferencesService()
      .then(({ data }) => {
        setFullPrefs(data);
        setNotifs({
          emailAlert: !!data.email_notif,
          telegramAlert: !!data.telegram_notif,
          browserNotif: !!data.browser_notif,
          soundAlert: !!data.alert_sound,
          criticalOnly: !!data.critical_only,
        });
      })
      .catch(() => notify("Impossible de charger les préférences"))
      .finally(() => setNotifsLoading(false));
  }, []);

  // ── Handlers save ────────────────────────────────────────────────
  const handleSaveGeneral = async () => {
    try {
      const { message } = await saveGeneralService(general);
      notify(message || "Général sauvegardé ✓");
    } catch (err) {
      notify("Erreur lors de la sauvegarde");
    }
  };

  const handleSaveThresholds = async () => {
    try {
      const { message } = await saveThresholdsService(thresholds);
      notify(message || "Seuils sauvegardés ✓");
    } catch (err) {
      notify("Erreur lors de la sauvegarde");
    }
  };

  const handleSaveZabbix = async () => {
    try {
      const { message } = await saveZabbixService(zabbix);
      notify(message || "Zabbix sauvegardé ✓");
    } catch (err) {
      notify("Erreur lors de la sauvegarde");
    }
  };

  const handleSaveReports = async () => {
    try {
      const { message } = await saveReportsService(reports);
      notify(message || "Email & Rapports sauvegardés ✓");
    } catch (err) {
      notify("Erreur lors de la sauvegarde");
    }
  };

  const handleSaveNotifs = async () => {
    try {
      await updatePreferencesService({
        email_notif: notifs.emailAlert ? 1 : 0,
        telegram_notif: notifs.telegramAlert ? 1 : 0,
        browser_notif: notifs.browserNotif ? 1 : 0,
        alert_sound: notifs.soundAlert ? 1 : 0,
        critical_only: notifs.criticalOnly ? 1 : 0,
        auto_report: fullPrefs?.auto_report ?? 1,
        dark_mode: fullPrefs?.dark_mode ?? 1,
      });
      notify("Notifications sauvegardées ✓");
    } catch (err) {
      notify(err.message);
    }
  };

  const updateThreshold = (metric, level, value) => {
    setThresholds((prev) => ({
      ...prev,
      [metric]: { ...prev[metric], [level]: parseInt(value) || 0 },
    }));
  };

  if (loading)
    return (
      <DashboardLayout>
        <p style={{ color: "var(--muted)", padding: 32 }}>
          Chargement des paramètres...
        </p>
      </DashboardLayout>
    );

  return (
    <DashboardLayout>
      {/* ONGLETS */}
      <div className="settings-tabs">
        {tabs.map((t) => (
          <button
            key={t.key}
            className={`stab ${tab === t.key ? "stab-active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ===== GÉNÉRAL ===== */}
      {tab === "general" && (
        <div className="settings-content">
          <div className="settings-card">
            <div className="sc-title">Informations de la plateforme</div>
            <div className="sc-sub">Configuration générale de NET-CTRL</div>
            <div className="settings-two-col">
              <div className="form-group">
                <label className="form-label">Nom de la plateforme</label>
                <input
                  className="form-input"
                  value={general.platformName}
                  onChange={(e) =>
                    setGeneral((p) => ({ ...p, platformName: e.target.value }))
                  }
                />
              </div>
              <div className="form-group">
                <label className="form-label">Nom de l'entreprise</label>
                <input
                  className="form-input"
                  value={general.companyName}
                  onChange={(e) =>
                    setGeneral((p) => ({ ...p, companyName: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="settings-two-col">
              <div className="form-group">
                <label className="form-label">Langue</label>
                <select
                  className="form-select"
                  value={general.language}
                  onChange={(e) =>
                    setGeneral((p) => ({ ...p, language: e.target.value }))
                  }
                >
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Fuseau horaire</label>
                <select
                  className="form-select"
                  value={general.timezone}
                  onChange={(e) =>
                    setGeneral((p) => ({ ...p, timezone: e.target.value }))
                  }
                >
                  <option value="Africa/Porto-Novo">
                    Africa/Porto-Novo (UTC+1)
                  </option>
                  <option value="UTC">UTC</option>
                  <option value="Europe/Paris">Europe/Paris (UTC+2)</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">
                Intervalle de rafraîchissement
              </label>
              <select
                className="form-select"
                value={general.refreshRate}
                onChange={(e) =>
                  setGeneral((p) => ({ ...p, refreshRate: e.target.value }))
                }
              >
                <option value="5">5 secondes</option>
                <option value="10">10 secondes</option>
                <option value="30">30 secondes</option>
                <option value="60">1 minute</option>
              </select>
            </div>
            <div className="btn-row">
              <button className="btn-primary" onClick={handleSaveGeneral}>
                Sauvegarder
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== SEUILS ===== */}
      {tab === "thresholds" && (
        <div className="settings-content">
          <div className="settings-card">
            <div className="sc-title">Seuils d'alerte</div>
            <div className="sc-sub">
              Définissez les seuils pour chaque niveau d'alerte
            </div>
            <div className="threshold-header">
              <span />
              <span className="th-head warn">Warning</span>
              <span className="th-head crit">Critique</span>
              <span className="th-head cata">Catastrophique</span>
            </div>
            {Object.entries(thresholds).map(([metric, levels]) => (
              <div key={metric} className="threshold-row">
                <span className="th-label">
                  {metric === "cpu"
                    ? "CPU (%)"
                    : metric === "ram"
                      ? "RAM (%)"
                      : metric === "disk"
                        ? "Disque (%)"
                        : "Réseau (Mbps)"}
                </span>
                {["warning", "critical", "catastrophic"].map((level) => (
                  <input
                    key={level}
                    className="th-input"
                    type="number"
                    value={levels[level]}
                    onChange={(e) =>
                      updateThreshold(metric, level, e.target.value)
                    }
                  />
                ))}
              </div>
            ))}
            <div className="btn-row" style={{ marginTop: 16 }}>
              <button className="btn-primary" onClick={handleSaveThresholds}>
                Sauvegarder
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== NOTIFICATIONS ===== */}
      {tab === "notifications" && (
        <div className="settings-content">
          <div className="settings-card">
            <div className="sc-title">Canaux de notification</div>
            <div className="sc-sub">
              Choisissez comment vous souhaitez être alerté
            </div>
            {notifsLoading || !notifs ? (
              <p style={{ color: "var(--muted)", fontSize: 13 }}>
                Chargement...
              </p>
            ) : (
              <>
                <div className="pref-list">
                  {[
                    {
                      key: "emailAlert",
                      label: "Alertes par email",
                      sub: "Recevoir un email à chaque alerte",
                    },
                    {
                      key: "telegramAlert",
                      label: "Alertes Telegram",
                      sub: "Notification via bot Telegram",
                    },
                    {
                      key: "browserNotif",
                      label: "Notifications navigateur",
                      sub: "Notification push dans le navigateur",
                    },
                    {
                      key: "soundAlert",
                      label: "Son d'alerte",
                      sub: "Jouer un son lors d'une alerte critique",
                    },
                    {
                      key: "criticalOnly",
                      label: "Critiques uniquement",
                      sub: "Ne notifier que les alertes de niveau critique",
                    },
                  ].map((pref) => (
                    <div key={pref.key} className="pref-row">
                      <div className="pref-info">
                        <span className="pref-label">{pref.label}</span>
                        <span className="pref-sub">{pref.sub}</span>
                      </div>
                      <Toggle
                        checked={notifs[pref.key]}
                        onChange={(val) =>
                          setNotifs((p) => ({ ...p, [pref.key]: val }))
                        }
                      />
                    </div>
                  ))}
                </div>
                <div className="btn-row" style={{ marginTop: 16 }}>
                  <button className="btn-primary" onClick={handleSaveNotifs}>
                    Sauvegarder
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ===== ZABBIX ===== */}
      {tab === "zabbix" && (
        <div className="settings-content">
          <div className="settings-card">
            <div className="sc-title">Connexion Zabbix</div>
            <div className="sc-sub">
              Configurez l'accès à votre serveur Zabbix
            </div>
            <div className="form-group">
              <label className="form-label">URL du serveur Zabbix</label>
              <input
                className="form-input"
                value={zabbix.url}
                onChange={(e) =>
                  setZabbix((p) => ({ ...p, url: e.target.value }))
                }
              />
            </div>
            <div className="settings-two-col">
              <div className="form-group">
                <label className="form-label">Utilisateur Zabbix</label>
                <input
                  className="form-input"
                  value={zabbix.user}
                  onChange={(e) =>
                    setZabbix((p) => ({ ...p, user: e.target.value }))
                  }
                />
              </div>
              <div className="form-group">
                <label className="form-label">Mot de passe</label>
                <input
                  className="form-input"
                  type="password"
                  placeholder="••••••••"
                  value={zabbix.password}
                  onChange={(e) =>
                    setZabbix((p) => ({ ...p, password: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">
                Intervalle de collecte (secondes)
              </label>
              <select
                className="form-select"
                value={zabbix.interval}
                onChange={(e) =>
                  setZabbix((p) => ({ ...p, interval: e.target.value }))
                }
              >
                <option value="10">10 secondes</option>
                <option value="30">30 secondes</option>
                <option value="60">1 minute</option>
              </select>
            </div>
            <div className="btn-row">
              <button className="btn-primary" onClick={handleSaveZabbix}>
                Sauvegarder
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== EMAIL & RAPPORTS ===== */}
      {tab === "reports" && (
        <div className="settings-content">
          <div className="settings-card">
            <div className="sc-title">Configuration email & Telegram</div>
            <div className="sc-sub">
              Paramètres pour les alertes et rapports automatiques
            </div>
            <div className="settings-two-col">
              <div className="form-group">
                <label className="form-label">Email destinataire</label>
                <input
                  className="form-input"
                  value={reports.emailTo}
                  onChange={(e) =>
                    setReports((p) => ({ ...p, emailTo: e.target.value }))
                  }
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email expéditeur</label>
                <input
                  className="form-input"
                  value={reports.emailFrom}
                  onChange={(e) =>
                    setReports((p) => ({ ...p, emailFrom: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">
                Mot de passe app Google (SMTP)
              </label>
              <input
                className="form-input"
                type="password"
                placeholder="••••••••••••••••"
                value={reports.smtpPassword}
                onChange={(e) =>
                  setReports((p) => ({ ...p, smtpPassword: e.target.value }))
                }
              />
            </div>
            <div className="settings-two-col">
              <div className="form-group">
                <label className="form-label">Token Telegram</label>
                <input
                  className="form-input"
                  placeholder="123456:ABC-DEF..."
                  value={reports.telegramToken}
                  onChange={(e) =>
                    setReports((p) => ({ ...p, telegramToken: e.target.value }))
                  }
                />
              </div>
              <div className="form-group">
                <label className="form-label">Chat ID Telegram</label>
                <input
                  className="form-input"
                  placeholder="-100123456789"
                  value={reports.telegramChatId}
                  onChange={(e) =>
                    setReports((p) => ({
                      ...p,
                      telegramChatId: e.target.value,
                    }))
                  }
                />
              </div>
            </div>
            <div className="settings-two-col">
              <div className="form-group">
                <label className="form-label">Jour d'envoi rapport</label>
                <select
                  className="form-select"
                  value={reports.sendDay}
                  onChange={(e) =>
                    setReports((p) => ({ ...p, sendDay: e.target.value }))
                  }
                >
                  <option value="monday">Lundi</option>
                  <option value="tuesday">Mardi</option>
                  <option value="wednesday">Mercredi</option>
                  <option value="thursday">Jeudi</option>
                  <option value="friday">Vendredi</option>
                  <option value="saturday">Samedi</option>
                  <option value="sunday">Dimanche</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Heure d'envoi</label>
                <input
                  className="form-input"
                  type="time"
                  value={reports.sendTime}
                  onChange={(e) =>
                    setReports((p) => ({ ...p, sendTime: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="pref-row">
              <div className="pref-info">
                <span className="pref-label">Envoi automatique</span>
                <span className="pref-sub">
                  Envoyer le rapport chaque semaine automatiquement
                </span>
              </div>
              <Toggle
                checked={reports.autoSend}
                onChange={(val) => setReports((p) => ({ ...p, autoSend: val }))}
              />
            </div>
            <div className="btn-row" style={{ marginTop: 16 }}>
              <button className="btn-primary" onClick={handleSaveReports}>
                Sauvegarder
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="settings-toast">{toast}</div>}
    </DashboardLayout>
  );
}
