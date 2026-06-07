import { useState, useEffect } from "react";
import { FiServer, FiWifi, FiMonitor } from "react-icons/fi";
import { getDevicesService, getDeviceMetricsService } from "../../api/services/devicesService";
import "./DeviceTable.scss";

const iconMap = {
  Serveur: <FiServer />,
  Routeur: <FiWifi />,
  Switch:  <FiWifi />,
  Poste:   <FiMonitor />,
};

const typeClass = {
  Serveur: "icon-server",
  Routeur: "icon-router",
  Switch:  "icon-switch",
  Poste:   "icon-pc",
};

function CpuBar({ value, status, loading }) {
  if (status === "offline") return <span className="cpu-na">—</span>;
  if (loading) return <span className="cpu-na">...</span>;
  const cls = value > 80 ? "crit" : value > 60 ? "warn" : "good";
  return (
    <div className="cpu-bar">
      <div className="bar-bg">
        <div className={`bar-fill ${cls}`} style={{ width: `${value}%` }} />
      </div>
      <span className="cpu-val">{value}%</span>
    </div>
  );
}

function DeviceRow({ device }) {
  const [metrics, setMetrics] = useState({ cpu: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (device.status === "offline") {
      setLoading(false);
      return;
    }

    const fetchMetrics = async () => {
      try {
        const result = await getDeviceMetricsService(device.id);
        // Défensif : ancien backend → result direct { cpu, ram, ... }
        //            nouveau backend → result.data   { cpu, ram, ... }
        setMetrics(result.data ?? result);
      } catch (err) {
        console.error("Erreur métriques :", err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
    const interval = setInterval(fetchMetrics, 5000);
    return () => clearInterval(interval);
  }, [device.id, device.status]);

  return (
    <tr>
      <td>
        <div className="device-name">
          <div className={`device-icon ${typeClass[device.type] || "icon-server"}`}>
            {iconMap[device.type] || <FiServer />}
          </div>
          <span className="name-text">{device.name}</span>
        </div>
      </td>
      <td><span className="ip">{device.ip}</span></td>
      <td><span className="type-badge">{device.type}</span></td>
      <td>
        <span className={`status-badge ${device.status}`}>
          <span className="dot" />
          {device.status === "online" ? "Online" : "Offline"}
        </span>
      </td>
      <td>
        <CpuBar
          value={metrics.cpu}
          status={device.status}
          loading={loading}
        />
      </td>
    </tr>
  );
}

export default function DeviceTable() {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDevices = async () => {
      try {
        const result = await getDevicesService();
        // Défensif : result direct ou wrappé
        setDevices(result.data ?? result);
      } catch (err) {
        console.error("Erreur DeviceTable :", err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDevices();
    const interval = setInterval(fetchDevices, 30000);
    return () => clearInterval(interval);
  }, []);

  const online = devices.filter(d => d.status === "online").length;

  if (loading) return (
    <div className="device-table-wrap">
      <div className="dt-loading">Chargement des équipements...</div>
    </div>
  );

  return (
    <div className="device-table-wrap">
      <div className="device-table-header">
        <span className="dt-title">Équipements réseau</span>
        <span className="dt-count">{devices.length} équipements · {online} en ligne</span>
      </div>

      <table className="device-table">
        <thead>
          <tr>
            <th>Équipement</th>
            <th>Adresse IP</th>
            <th>Type</th>
            <th>Statut</th>
            <th>CPU</th>
          </tr>
        </thead>
        <tbody>
          {devices.map(device => (
            <DeviceRow key={device.id} device={device} />
          ))}
        </tbody>
      </table>
    </div>
  );
}