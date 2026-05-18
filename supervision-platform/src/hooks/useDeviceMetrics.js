import { useState, useEffect } from "react";
import { getDeviceMetricsService } from "../api/services/devicesService";

export default function useDeviceMetrics(deviceId) {
  const [metrics, setMetrics] = useState({
    cpu: 0, ram: 0, disk: 0, network: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!deviceId) return;

    const fetchMetrics = async () => {
      try {
        const result = await getDeviceMetricsService(deviceId);
        setMetrics(result.data);
      } catch (err) {
        console.error("Erreur métriques :", err.message);
      } finally {
        setLoading(false);
      }
    };

    // Charger immédiatement
    fetchMetrics();

    // Rafraîchir toutes les 5 secondes
    const interval = setInterval(fetchMetrics, 5000);
    return () => clearInterval(interval);

  }, [deviceId]);

  return { metrics, loading };
}