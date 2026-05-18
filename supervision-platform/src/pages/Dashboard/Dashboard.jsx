import DashboardLayout from "../../layouts/DashboardLayout/DashboardLayout";
import StatCard from "../../components/StatCard/StatCard";
import CpuMiniGraph from "../../components/CpuMiniGraph/CpuMiniGraph";

import useSystemMetrics from "../../hooks/useSystemMetrics";

import "./Dashboard.scss";
import { useState, useEffect } from "react";
import { getAlertsService } from "../../api/services/alertsService";
import { getDevicesService } from "../../api/services/devicesService";

import { FiAlertTriangle, FiCheckCircle } from "react-icons/fi";
import AlertBanner from "../../components/AlertBanner/AlertBanner";
import DeviceTable from "../../components/DeviceTable/DeviceTable";
import RecentIncidents from "../../components/RecentIncidents/RecentIncidents";
import QuickActions from "../../components/QuickActions/QuickActions";
import TopDevices from "../../components/TopDevices/TopDevices";

export default function Dashboard() {
  const metrics = useSystemMetrics();

  const [alerts, setAlerts] = useState([]);
  const [devices, setDevices] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [alertsResult, devicesResult] = await Promise.all([
          getAlertsService(),
          getDevicesService(),
        ]);
        setAlerts(alertsResult.data);
        setDevices(devicesResult.data);
      } catch (err) {
        console.error("Erreur Dashboard :", err.message);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  // SEUILS métriques
  const cpuCritical = metrics.cpu > 80;
  const ramCritical = metrics.ram > 85;
  const diskCritical = metrics.disk > 90;
  const networkCritical = metrics.network > 150;

  const hasAlert =
    cpuCritical || ramCritical || diskCritical || networkCritical;
  const alertCount = cpuCritical + ramCritical + diskCritical + networkCritical;

  // Données réelles depuis le backend
  const activeAlerts = alerts.filter((a) => a.status !== "resolved").length;
  const onlineDevices = devices.filter((d) => d.status === "online").length;
  const totalDevices = devices.length;
  const uptime =
    totalDevices > 0
      ? ((onlineDevices / totalDevices) * 100).toFixed(1) + "%"
      : "—";
  return (
    <DashboardLayout>
      <AlertBanner
        alertCount={alertCount}
        cpuCritical={cpuCritical}
        ramCritical={ramCritical}
        diskCritical={diskCritical}
        networkCritical={networkCritical}
      />

      {/* ================= KPI LIVE (RÉSUMÉ INTELLIGENT) ================= */}
      <div className="dashboard-grid">
        <StatCard
          title="System Status"
          value={hasAlert ? "CRITICAL" : "STABLE"}
          level={hasAlert ? "critical" : "good"}
        />
        <StatCard
          title="Services actifs"
          value={`${onlineDevices} / ${totalDevices}`}
          level={onlineDevices === totalDevices ? "good" : "warning"}
        />
        <StatCard
          title="Alertes actives"
          value={activeAlerts}
          level={
            activeAlerts >= 2
              ? "critical"
              : activeAlerts === 1
                ? "warning"
                : "good"
          }
        />
        <StatCard
          title="Disponibilité"
          value={uptime}
          level={onlineDevices === totalDevices ? "good" : "warning"}
        />
      </div>
      <RecentIncidents />
      <QuickActions />
      <TopDevices />

      {/* ================= ZONE 3 COLONNES ================= */}
      <div className="dashboard-3col">
        {/* GRAPHS LIVE */}
        <div className="dashboard-section">
          <h2>CPU en temps réel</h2>
          <CpuMiniGraph value={metrics.cpu} />
          <h2>RAM en temps réel</h2>
          <CpuMiniGraph value={metrics.ram} />
          <h2>DISK en temps réel</h2>
          <CpuMiniGraph value={metrics.disk} />
          <h2>RÉSEAU en temps réel</h2>
          <CpuMiniGraph value={metrics.network / 2} />
        </div>
        {/* STATUS SYSTEM */}
        <div className="dashboard-section">
          <h2>État du système</h2>
          <div className="status-box">
            <div className="status-item">
              <span>CPU</span>
              <strong className={cpuCritical ? "critical" : "good"}>
                {metrics.cpu.toFixed(1)}%
              </strong>
            </div>

            <div className="status-item">
              <span>RAM</span>
              <strong className={ramCritical ? "critical" : "good"}>
                {metrics.ram.toFixed(1)}%
              </strong>
            </div>

            <div className="status-item">
              <span>DISK</span>
              <strong className={diskCritical ? "critical" : "good"}>
                {metrics.disk.toFixed(1)}%
              </strong>
            </div>

            <div className="status-item">
              <span>RÉSEAU</span>
              <strong className={networkCritical ? "critical" : "good"}>
                {metrics.network.toFixed(1)} Mbps
              </strong>
            </div>

            <div className="status-item">
              <span>Global</span>
              <strong className={hasAlert ? "critical" : "good"}>
                {hasAlert ? "CRITICAL" : "STABLE"}
              </strong>
            </div>
          </div>
        </div>

        {/* LOGS */}
        <div className="dashboard-section">
          <h2>Activité temps réel</h2>
          <div className="log-box">
            {cpuCritical && (
              <div className="log critical">
                <FiAlertTriangle /> CPU critique ({metrics.cpu.toFixed(1)}%)
              </div>
            )}

            {ramCritical && (
              <div className="log critical">
                <FiAlertTriangle /> RAM critique ({metrics.ram.toFixed(1)}%)
              </div>
            )}

            {diskCritical && (
              <div className="log critical">
                <FiAlertTriangle /> DISK critique ({metrics.disk.toFixed(1)}%)
              </div>
            )}

            {networkCritical && (
              <div className="log critical">
                <FiAlertTriangle /> Réseau critique (
                {metrics.network.toFixed(1)} Mbps)
              </div>
            )}

            {!hasAlert && (
              <div className="log success">
                <FiCheckCircle /> Système stable
              </div>
            )}
          </div>
        </div>
      </div>
      <DeviceTable />
    </DashboardLayout>
  );
}
