import { useState, useEffect } from "react";
import { getDeviceMetricsService } from "../api/services/devicesService";

export default function useSystemMetrics() {
  const [metrics, setMetrics] = useState({
    cpu: 0, ram: 0, disk: 0, network: 0
  });

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        // On prend les métriques du serveur principal (id: 1)
        const result = await getDeviceMetricsService("1");
        setMetrics(result.data);
      } catch (err) {
        console.error("Erreur métriques dashboard :", err.message);
      }
    };

    // Charger immédiatement
    fetchMetrics();

    // Rafraîchir toutes les 5 secondes
    const interval = setInterval(fetchMetrics, 5000);
    return () => clearInterval(interval);

  }, []);

  return metrics;
}