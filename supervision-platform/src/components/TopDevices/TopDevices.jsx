import { useState, useEffect } from "react";
import { FiCpu, FiServer, FiDatabase } from "react-icons/fi";
import { getDevicesService } from "../../api/services/devicesService";
import { getDeviceMetricsService } from "../../api/services/devicesService";
import "./TopDevices.scss";

const metrics = [
  { key: "cpu",  label: "CPU",    icon: <FiCpu />      },
  { key: "ram",  label: "RAM",    icon: <FiServer />   },
  { key: "disk", label: "Disque", icon: <FiDatabase /> },
];

const rankClass = ["rank-1", "rank-2", "rank-3"];

function getBarClass(value) {
  if (value >= 90) return "bar-critical";
  if (value >= 70) return "bar-warning";
  return "bar-good";
}

function getValClass(value) {
  if (value >= 90) return "val-critical";
  if (value >= 70) return "val-warning";
  return "val-good";
}

export default function TopDevices() {
  const [devicesWithMetrics, setDevicesWithMetrics] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        // 1. Récupérer la liste des devices
        const devicesResult = await getDevicesService();
        const onlineDevices = devicesResult.data.filter(d => d.status === "online");

        // 2. Récupérer les métriques de chaque device en parallèle
        const withMetrics = await Promise.all(
          onlineDevices.map(async (device) => {
            try {
              const metricsResult = await getDeviceMetricsService(device.id);
              return { ...device, ...metricsResult.data };
            } catch {
              return { ...device, cpu: 0, ram: 0, disk: 0, network: 0 };
            }
          })
        );

        setDevicesWithMetrics(withMetrics);
      } catch (err) {
        console.error("Erreur TopDevices :", err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();

    // Rafraîchir toutes les 10 secondes
    const interval = setInterval(fetchAll, 10000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <div className="top-devices-wrap">Chargement...</div>;

  return (
    <div className="top-devices-wrap">
      <div className="td-header">
        <span className="td-title">Top 3 équipements les plus sollicités</span>
      </div>

      <div className="td-cols">
        {metrics.map(metric => {
          const sorted = [...devicesWithMetrics]
            .sort((a, b) => b[metric.key] - a[metric.key])
            .slice(0, 3);

          return (
            <div key={metric.key} className="td-col">
              <div className="td-col-title">
                {metric.icon}
                {metric.label}
              </div>

              {sorted.map((device, i) => (
                <div key={device.id} className="td-item">
                  <span className={`td-rank ${rankClass[i]}`}>{i + 1}</span>
                  <div className="td-info">
                    <span className="td-name">{device.name}</span>
                    <div className="td-bar-bg">
                      <div
                        className={`td-bar-fill ${getBarClass(device[metric.key])}`}
                        style={{ width: `${device[metric.key]}%` }}
                      />
                    </div>
                  </div>
                  <span className={`td-val ${getValClass(device[metric.key])}`}>
                    {device[metric.key]}%
                  </span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}