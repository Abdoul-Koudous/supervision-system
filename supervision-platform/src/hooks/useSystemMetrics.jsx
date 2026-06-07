import { useState, useEffect } from "react";
import { getDeviceMetricsService } from "../api/services/devicesService";

export default function useSystemMetrics() {
  const [metrics, setMetrics] = useState({
    cpu: 0, ram: 0, disk: 0, network: 0,
  });

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const result = await getDeviceMetricsService("1");
        // Défensif : ancien backend → result direct  { cpu, ram, ... }
        //            nouveau backend → result.data    { cpu, ram, ... }
        setMetrics(result.data ?? result);
      } catch (err) {
        console.error("Erreur métriques dashboard :", err.message);
      }
    };

    fetchMetrics();
    const interval = setInterval(fetchMetrics, 5000);
    return () => clearInterval(interval);
  }, []);

  return metrics;
}