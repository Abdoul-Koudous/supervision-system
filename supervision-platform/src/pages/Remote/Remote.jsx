import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout/DashboardLayout";
import { remoteService } from "../../api/services/remoteService";
import { FiServer, FiWifi, FiMonitor, FiTerminal } from "react-icons/fi";
import SSHTerminal from "../../components/terminal/SSHTerminal";
import "./Remote.scss";

const GUACAMOLE_URL = "http://192.168.56.10:8080/guacamole";

const iconMap = {
  Serveur:            { icon: <FiServer />,  cls: "di-server" },
  Routeur:            { icon: <FiWifi />,    cls: "di-router" },
  Switch:             { icon: <FiWifi />,    cls: "di-switch" },
  Poste:              { icon: <FiMonitor />, cls: "di-pc" },
  "Zabbix servers":   { icon: <FiServer />,  cls: "di-server" },
  "Discovered hosts": { icon: <FiMonitor />, cls: "di-pc" },
};

export default function Remote() {
  const [searchParams]  = useSearchParams();
  const preselectedId   = searchParams.get("deviceId");

  const [devices, setDevices]   = useState([]);
  const [selected, setSelected] = useState(null);
  const [mode, setMode]         = useState("ssh");
  const [loading, setLoading]   = useState(true);
  const [rdpReady, setRdpReady] = useState(false);

  // ── Charger les équipements ──────────────────────────────
  useEffect(() => {
    const fetchDevices = async () => {
      try {
        const res        = await remoteService.getDevices();
        const allDevices = res.data || [];
        setDevices(allDevices);

        // ✅ Priorité 1 : deviceId passé depuis DeviceDetail
        if (preselectedId) {
          const found = allDevices.find(
            d => String(d.id) === String(preselectedId) ||
                 String(d.hostid) === String(preselectedId)
          );
          if (found && found.status !== "offline") {
            setSelected(found);
            if (found.rdp)      setMode("rdp");
            else if (found.ssh) setMode("ssh");
            return;
          }
        }

        // Priorité 2 : premier device avec SSH
        const withSSH = allDevices.filter(
          d => d.ssh !== null && d.ip && !d.ip.startsWith("127.")
        );
        // Priorité 3 : premier device online
        const firstUp = allDevices.find(
          d => d.status !== "offline" && d.ip && !d.ip.startsWith("127.")
        );

        if (withSSH.length > 0) setSelected(withSSH[0]);
        else if (firstUp)       setSelected(firstUp);

      } catch (err) {
        console.error("Erreur chargement équipements:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchDevices();
  }, [preselectedId]);

  // ── Reset rdpReady quand on change de device ou de mode ──
  useEffect(() => { setRdpReady(false); }, [selected, mode]);

  const canSSH = (device) =>
    device?.ssh !== null && device?.ip && !device.ip.startsWith("127.");

  const canRDP = (device) => device?.rdp !== null;

  const getCapabilityBadge = (device) => {
    const badges = [];
    if (device.ssh) badges.push("SSH");
    if (device.rdp) badges.push("RDP");
    return badges.join(" · ") || "—";
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="remote-topbar">
          <span className="remote-title">Télégestion</span>
        </div>
        <div style={{ padding: "20px", color: "#8b949e" }}>Chargement...</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="remote-topbar">
        <span className="remote-title">Télégestion</span>
      </div>

      <div className="remote-layout">
        {/* ── PANNEAU GAUCHE ─────────────────────────────── */}
        <div className="remote-panel">
          <div className="rp-section-title">Équipements</div>
          <div className="device-list">
            {devices.length === 0 ? (
              <div style={{ padding: "10px", color: "#8b949e", fontSize: "12px" }}>
                Aucun équipement trouvé
              </div>
            ) : (
              devices.map((device) => {
                const isOffline     = device.status === "offline";
                const hasSSH        = !!device.ssh;
                const { icon, cls } = iconMap[device.type] || iconMap["Serveur"];
                return (
                  <div
                    key={device.id}
                    className={`device-item
                      ${selected?.id === device.id ? "is-selected" : ""}
                      ${isOffline ? "is-offline" : ""}
                    `}
                    onClick={() => {
                      if (!isOffline) {
                        setSelected(device);
                        if (device.rdp)      setMode("rdp");
                        else if (device.ssh) setMode("ssh");
                      }
                    }}
                    title={isOffline ? "Équipement hors ligne" : getCapabilityBadge(device)}
                  >
                    <div className={`di-icon ${cls}`}>{icon}</div>
                    <div className="di-info">
                      <div className="di-name">{device.name}</div>
                      <div className="di-ip">
                        {device.ip}
                        {!isOffline && (
                          <span style={{
                            marginLeft: 6, fontSize: 9, opacity: 0.5,
                            color: hasSSH ? "#3fb950" : "#8b949e",
                          }}>
                            {getCapabilityBadge(device)}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className={`di-dot ${isOffline ? "dot-off" : "dot-on"}`} />
                  </div>
                );
              })
            )}
          </div>

          <div className="rp-section-title" style={{ marginTop: 16 }}>
            Mode de connexion
          </div>
          <div className="mode-btns">
            <button
              className={`mode-btn ${mode === "ssh" ? "mode-active" : ""}`}
              onClick={() => setMode("ssh")}
            >
              <FiTerminal className="mode-icon" />
              WebSSH
            </button>
            <button
              className={`mode-btn ${mode === "rdp" ? "mode-active" : ""}`}
              onClick={() => setMode("rdp")}
            >
              <FiMonitor className="mode-icon" />
              RDP
            </button>
          </div>

          {selected && (
            <div className="rp-device-info">
              <div className="rp-section-title" style={{ marginTop: 16 }}>
                Connexion active
              </div>
              <div style={{ fontSize: 11, color: "#8b949e", padding: "4px 0" }}>
                <div>🖥️  {selected.name}</div>
                <div>🌐 {selected.ip}</div>
                {mode === "ssh" && selected.ssh && (
                  <>
                    <div>👤 {selected.ssh.username}</div>
                    <div>🔌 SSH :{selected.ssh.port || 22}</div>
                  </>
                )}
                {mode === "rdp" && selected.rdp && (
                  <>
                    <div>👤 {selected.rdp.username}</div>
                    <div>🔌 RDP :{selected.rdp.port || 3389}</div>
                  </>
                )}
                {mode === "ssh" && !selected.ssh && (
                  <div style={{ color: "#f85149", marginTop: 4 }}>
                    ⚠️ Macros SSH non configurées
                  </div>
                )}
                {mode === "rdp" && !selected.rdp && (
                  <div style={{ color: "#f85149", marginTop: 4 }}>
                    ⚠️ RDP non activé sur cet équipement
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── ZONE DROITE ────────────────────────────────── */}
        {mode === "ssh" ? (
          selected && canSSH(selected) ? (
            <div className="terminal">
              <div className="terminal-bar">
                <span className="t-dot t-red" />
                <span className="t-dot t-yellow" />
                <span className="t-dot t-green" />
                <span className="t-title">
                  {selected.ssh.username}@{selected.name} — WebSSH
                </span>
              </div>
              <div className="t-body">
                <SSHTerminal device={selected} />
              </div>
            </div>
          ) : selected && !canSSH(selected) ? (
            <div className="rdp-screen">
              <FiTerminal className="rdp-icon" style={{ opacity: 0.3 }} />
              <span className="rdp-title">SSH non configuré</span>
              <span style={{ fontSize: 12, color: "#8b949e", marginTop: 8 }}>
                Macros {"{$SSH_USER}"} et {"{$SSH_PASS}"} absentes dans Zabbix.
                <br />Relancez <code>install-all.sh</code> pour les configurer.
              </span>
            </div>
          ) : (
            <div className="rdp-screen">
              <FiTerminal className="rdp-icon" />
              <span className="rdp-title">Sélectionnez un équipement</span>
            </div>
          )
        ) : (
          selected && canRDP(selected) ? (
            <div className="terminal">
              <div className="terminal-bar">
                <span className="t-dot t-red" />
                <span className="t-dot t-yellow" />
                <span className="t-dot t-green" />
                <span className="t-title">
                  {selected.name} — Bureau à distance (RDP)
                </span>
                <span style={{ marginLeft: "auto", fontSize: 11, color: "#8b949e", paddingRight: 12 }}>
                  {selected.ip}:{selected.rdp?.port || 3389}
                </span>
              </div>
              <div className="t-body" style={{ position: "relative" }}>
                {!rdpReady && (
                  <div style={{
                    position: "absolute", inset: 0,
                    display: "flex", flexDirection: "column",
                    alignItems: "center", justifyContent: "center",
                    background: "#0d1117", color: "#8b949e", gap: 12, zIndex: 2,
                  }}>
                    <FiMonitor size={40} style={{ opacity: 0.4 }} />
                    <span style={{ fontSize: 13 }}>Connexion RDP en cours...</span>
                    <span style={{ fontSize: 11, opacity: 0.6 }}>
                      {selected.ip}:{selected.rdp?.port || 3389}
                    </span>
                  </div>
                )}
                <iframe
                  key={selected.id}
                  src={GUACAMOLE_URL}
                  style={{
                    width: "100%", height: "100%",
                    border: "none", display: "block",
                    opacity: rdpReady ? 1 : 0,
                    transition: "opacity 0.3s",
                  }}
                  onLoad={() => setRdpReady(true)}
                  title={`RDP - ${selected.name}`}
                  allow="clipboard-read; clipboard-write"
                />
              </div>
            </div>
          ) : selected && !canRDP(selected) ? (
            <div className="rdp-screen">
              <FiMonitor className="rdp-icon" style={{ opacity: 0.3 }} />
              <span className="rdp-title">RDP non activé</span>
              <span style={{ fontSize: 12, color: "#8b949e", marginTop: 8 }}>
                Macro {"{$RDP_ENABLED}"} = 0 sur cet équipement.
                <br />Seuls les postes Windows ont le RDP activé.
              </span>
            </div>
          ) : (
            <div className="rdp-screen">
              <FiMonitor className="rdp-icon" />
              <span className="rdp-title">Sélectionnez un équipement</span>
            </div>
          )
        )}
      </div>
    </DashboardLayout>
  );
}