import { useState } from "react";
import DashboardLayout from "../../layouts/DashboardLayout/DashboardLayout";
import { devicesData } from "../../data/devicesData";
import { FiServer, FiWifi, FiMonitor, FiTerminal } from "react-icons/fi";
import "./Remote.scss";

const iconMap = {
  Serveur: { icon: <FiServer />,  cls: "di-server" },
  Routeur: { icon: <FiWifi />,    cls: "di-router" },
  Switch:  { icon: <FiWifi />,    cls: "di-switch" },
  Poste:   { icon: <FiMonitor />, cls: "di-pc"     },
};

const sshSessions = {
  "SRV-PRINCIPAL": [
    { type: "ok",  text: "Connected to 192.168.1.10 via SSH"        },
    { type: "out", text: "Welcome to Ubuntu 22.04.3 LTS"            },
    { type: "gap"                                                    },
    { type: "cmd", prompt: "admin@SRV-PRINCIPAL:~$", cmd: "top -bn1 | grep \"Cpu(s)\"" },
    { type: "out", text: "%Cpu(s): 87.3 us,  2.1 sy,  0.0 ni,  9.8 id" },
    { type: "cmd", prompt: "admin@SRV-PRINCIPAL:~$", cmd: "free -h" },
    { type: "out", text: "Mem:  15Gi  13Gi  1.2Gi  0.0B  0.7Gi  1.3Gi" },
  ],
  "SRV-BACKUP": [
    { type: "ok",  text: "Connected to 192.168.1.11 via SSH"        },
    { type: "out", text: "Welcome to Ubuntu 22.04.3 LTS"            },
    { type: "gap"                                                    },
    { type: "cmd", prompt: "admin@SRV-BACKUP:~$", cmd: "df -h /"   },
    { type: "out", text: "Filesystem  Size  Used  Avail Use% Mounted" },
    { type: "out", text: "/dev/sda1   500G  465G   35G  93% /"      },
    { type: "cmd", prompt: "admin@SRV-BACKUP:~$", cmd: "uptime"     },
    { type: "out", text: " 14:22:01 up 12 days, 3:41, 1 user, load average: 0.42" },
  ],
  "RTR-CORE": [
    { type: "ok",  text: "Connected to 192.168.1.1 via SSH"         },
    { type: "gap"                                                    },
    { type: "cmd", prompt: "admin@RTR-CORE:~$", cmd: "show interfaces status" },
    { type: "out", text: "Gi0/0  connected   100  a-full a-100 RJ45" },
    { type: "out", text: "Gi0/1  connected   100  a-full a-100 RJ45" },
    { type: "cmd", prompt: "admin@RTR-CORE:~$", cmd: "show version | grep uptime" },
    { type: "out", text: "Router uptime is 5 days, 14 hours, 22 minutes" },
  ],
  "PC-ADMIN": [
    { type: "ok",  text: "Connected to 192.168.1.50 via SSH"        },
    { type: "gap"                                                    },
    { type: "cmd", prompt: "admin@PC-ADMIN:~$", cmd: "ps aux --sort=-%cpu | head -5" },
    { type: "out", text: "USER   PID %CPU %MEM    VSZ   RSS COMMAND"  },
    { type: "out", text: "admin 1234 72.3  8.1 524288 81920 chrome"   },
    { type: "out", text: "admin 1235  1.2  2.3 131072 23040 node"     },
  ],
};

export default function Remote() {
  const onlineDevices = devicesData.filter(d => d.status === "online");
  const [selected, setSelected] = useState(onlineDevices[0]);
  const [mode, setMode]         = useState("ssh"); // "ssh" | "rdp"

  const session = sshSessions[selected?.name] || [];
  const prompt  = `admin@${selected?.name}:~$`;

  return (
    <DashboardLayout>

      <div className="remote-topbar">
        <span className="remote-title">Télégestion</span>
      </div>

      <div className="remote-layout">

        {/* PANNEAU GAUCHE */}
        <div className="remote-panel">

          <div className="rp-section-title">Équipements</div>
          <div className="device-list">
            {devicesData.map(device => {
              const isOffline = device.status === "offline";
              const { icon, cls } = iconMap[device.type] || iconMap["Serveur"];
              return (
                <div
                  key={device.id}
                  className={`device-item
                    ${selected?.id === device.id ? "is-selected" : ""}
                    ${isOffline ? "is-offline" : ""}
                  `}
                  onClick={() => !isOffline && setSelected(device)}
                >
                  <div className={`di-icon ${cls}`}>{icon}</div>
                  <div className="di-info">
                    <div className="di-name">{device.name}</div>
                    <div className="di-ip">{device.ip}</div>
                  </div>
                  <span className={`di-dot ${isOffline ? "dot-off" : "dot-on"}`} />
                </div>
              );
            })}
          </div>

          <div className="rp-section-title" style={{ marginTop: 16 }}>Mode de connexion</div>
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

        </div>

        {/* ZONE DROITE */}
        {mode === "ssh" ? (
          <div className="terminal">
            <div className="terminal-bar">
              <span className="t-dot t-red"   />
              <span className="t-dot t-yellow"/>
              <span className="t-dot t-green" />
              <span className="t-title">
                {selected ? `admin@${selected.name} — WebSSH` : "Aucun équipement sélectionné"}
              </span>
            </div>
            <div className="t-body">
              {session.map((line, i) => {
                if (line.type === "gap") return <div key={i} className="t-line">&nbsp;</div>;
                if (line.type === "ok")  return <div key={i} className="t-line t-ok">{line.text}</div>;
                if (line.type === "out") return <div key={i} className="t-line t-out">{line.text}</div>;
                if (line.type === "err") return <div key={i} className="t-line t-err">{line.text}</div>;
                if (line.type === "cmd") return (
                  <div key={i} className="t-line">
                    <span className="t-prompt">{line.prompt}</span>{" "}
                    <span className="t-cmd">{line.cmd}</span>
                  </div>
                );
                return null;
              })}
              <div className="t-line">
                <span className="t-prompt">{prompt}</span>{" "}
                <span className="t-cursor" />
              </div>
            </div>
          </div>
        ) : (
          <div className="rdp-screen">
            <FiMonitor className="rdp-icon" />
            <span className="rdp-title">Bureau à distance — {selected?.name}</span>
            <span className="rdp-sub">La connexion RDP sera disponible après intégration backend</span>
          </div>
        )}

      </div>

    </DashboardLayout>
  );
}