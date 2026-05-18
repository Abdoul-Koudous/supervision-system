import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout/DashboardLayout";
import { deviceDetailData } from "../../data/deviceDetailData";
import OverviewTab from "../../components/DeviceDetail/OverviewTab/OverviewTab";
import NetworkTab from "../../components/DeviceDetail/NetworkTab/NetworkTab";
import ProcessTab from "../../components/DeviceDetail/ProcessTab/ProcessTab";
import HistoryTab from "../../components/DeviceDetail/HistoryTab/HistoryTab";
import {
  FiArrowLeft, FiTerminal, FiRefreshCw,
  FiServer, FiWifi, FiMonitor,
} from "react-icons/fi";
import "./DeviceDetail.scss";

const tabs = [
  { key: "overview", label: "Aperçu"     },
  { key: "network",  label: "Réseau"     },
  { key: "process",  label: "Processus"  },
  { key: "history",  label: "Historique" },
];

const iconMap = {
  Serveur: <FiServer />,
  Routeur: <FiWifi />,
  Poste:   <FiMonitor />,
};

export default function DeviceDetail() {
  const { id }        = useParams();
  const navigate      = useNavigate();
  const [tab, setTab] = useState("overview");

  const device = deviceDetailData[parseInt(id)];

  if (!device) return (
    <DashboardLayout>
      <div className="dd-notfound">Équipement introuvable.</div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout>

      {/* HEADER */}
      <div className="dd-header">
        <button className="dd-back" onClick={() => navigate("/devices")}>
          <FiArrowLeft /> Équipements
        </button>

        <div className="dd-identity">
          <div className="dd-icon">{iconMap[device.type] || <FiServer />}</div>
          <div className="dd-info">
            <h1 className="dd-name">{device.name}</h1>
            <div className="dd-meta">
              <span>{device.ip}</span>
              <span>·</span>
              <span>{device.os}</span>
              <span>·</span>
              <span>Uptime : {device.uptime}</span>
              <span>·</span>
              <span className="dd-lastseen">Vu {device.lastSeen}</span>
            </div>
          </div>
          <span className={`dd-status ${device.status}`}>
            <span className="dd-dot" />
            {device.status === "online" ? "En ligne" : "Hors ligne"}
          </span>
        </div>

        <div className="dd-actions">
          <button className="dd-btn" onClick={() => navigate("/remote")}>
            <FiTerminal /> WebSSH
          </button>
          <button className="dd-btn">
            <FiRefreshCw /> Redémarrer
          </button>
        </div>
      </div>

      {/* ONGLETS */}
      <div className="dd-tabs">
        {tabs.map(t => (
          <button
            key={t.key}
            className={`dd-tab ${tab === t.key ? "dd-tab-active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* CONTENU */}
      <div className="dd-content">
        {tab === "overview" && <OverviewTab device={device} />}
        {tab === "network"  && <NetworkTab  device={device} />}
        {tab === "process"  && <ProcessTab  device={device} />}
        {tab === "history"  && <HistoryTab  device={device} />}
      </div>

    </DashboardLayout>
  );
}