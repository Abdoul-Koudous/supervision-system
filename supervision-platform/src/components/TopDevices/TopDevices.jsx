import { useState, useEffect } from "react";
import { FiCpu, FiServer, FiDatabase } from "react-icons/fi";

import {
  getDevicesService,
  getDeviceMetricsService,
} from "../../api/services/devicesService";

import "./TopDevices.scss";

const metrics = [
  {
    key: "cpu",
    label: "CPU",
    icon: <FiCpu />,
  },
  {
    key: "ram",
    label: "RAM",
    icon: <FiServer />,
  },
  {
    key: "disk",
    label: "Disque",
    icon: <FiDatabase />,
  },
];

const rankClass = ["rank-1", "rank-2", "rank-3"];

// ─────────────────────────────────────────────
// BAR COLORS
// ─────────────────────────────────────────────
function getBarClass(value = 0) {
  if (value >= 90) return "bar-critical";
  if (value >= 70) return "bar-warning";
  return "bar-good";
}

// ─────────────────────────────────────────────
// VALUE COLORS
// ─────────────────────────────────────────────
function getValClass(value = 0) {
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
        // ─────────────────────────────────────
        // 1. RÉCUPÉRER LES DEVICES
        // ─────────────────────────────────────
        const devicesResult = await getDevicesService();

        console.log("DEVICES :", devicesResult);

        const onlineDevices = devicesResult.data.filter(
          (d) => d.status === "online"
        );

        // ─────────────────────────────────────
        // 2. RÉCUPÉRER LES MÉTRIQUES
        // ─────────────────────────────────────
        const withMetrics = await Promise.all(
          onlineDevices.map(async (device) => {
            try {
              const metricsResult = await getDeviceMetricsService(device.id);

              console.log(
                `METRICS DEVICE ${device.id} :`,
                metricsResult
              );

              // IMPORTANT :
              // metricsResult retourne DIRECTEMENT :
              // { cpu, ram, disk, network }

              return {
                ...device,
                cpu: metricsResult.cpu || 0,
                ram: metricsResult.ram || 0,
                disk: metricsResult.disk || 0,
                network: metricsResult.network || 0,
              };

            } catch (err) {
              console.error(
                `Erreur métriques device ${device.id} :`,
                err.message
              );

              return {
                ...device,
                cpu: 0,
                ram: 0,
                disk: 0,
                network: 0,
              };
            }
          })
        );

        console.log("WITH METRICS :", withMetrics);

        setDevicesWithMetrics(withMetrics);

      } catch (err) {
        console.error("Erreur TopDevices :", err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();

    // ─────────────────────────────────────
    // REFRESH CHAQUE 10s
    // ─────────────────────────────────────
    const interval = setInterval(fetchAll, 10000);

    return () => clearInterval(interval);

  }, []);

  // ─────────────────────────────────────────
  // LOADING
  // ─────────────────────────────────────────
  if (loading) {
    return (
      <div className="top-devices-wrap">
        Chargement...
      </div>
    );
  }

  return (
    <div className="top-devices-wrap">

      {/* HEADER */}
      <div className="td-header">
        <span className="td-title">
          Top 3 équipements les plus sollicités
        </span>
      </div>

      {/* COLONNES */}
      <div className="td-cols">

        {metrics.map((metric) => {

          const sorted = [...devicesWithMetrics]
            .sort(
              (a, b) =>
                (b[metric.key] || 0) -
                (a[metric.key] || 0)
            )
            .slice(0, 3);

          return (
            <div key={metric.key} className="td-col">

              {/* TITRE */}
              <div className="td-col-title">
                {metric.icon}
                <span>{metric.label}</span>
              </div>

              {/* ITEMS */}
              {sorted.map((device, i) => {

                const value = device[metric.key] || 0;

                return (
                  <div
                    key={`${metric.key}-${device.id}`}
                    className="td-item"
                  >
                    {/* RANK */}
                    <span
                      className={`td-rank ${rankClass[i]}`}
                    >
                      {i + 1}
                    </span>

                    {/* INFO */}
                    <div className="td-info">

                      <span className="td-name">
                        {device.name}
                      </span>

                      <div className="td-bar-bg">
                        <div
                          className={`td-bar-fill ${getBarClass(value)}`}
                          style={{
                            width: `${Math.min(value, 100)}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* VALUE */}
                    <span
                      className={`td-val ${getValClass(value)}`}
                    >
                      {value}%
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}