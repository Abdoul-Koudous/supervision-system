import { useState, useEffect } from "react";
import { getDeviceMetricsService } from "../api/services/devicesService";
import useSocket from "./useSocket";

export default function useDeviceMetrics(deviceId) {
  const [metrics, setMetrics] = useState({
    cpu: 0, ram: 0, disk: 0, network: 0
  });
  const [loading, setLoading] = useState(true);
  const socket = useSocket();

  useEffect(() => {
    if (!deviceId) {
      setLoading(false);
      return;
    }

    // 1. Charge les métriques initiales via HTTP
    getDeviceMetricsService(deviceId)
      .then(data => {
        setMetrics(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));

    // 2. WebSocket — subscribe au device
    if (socket) {
      socket.emit('subscribe:device', deviceId);

      // Écoute les métriques temps réel
      socket.on('metrics:update', (data) => {
        console.log('📡 metrics:update reçu !', data.timestamp); // ← log ici
        const device = data.devices?.find(d => d.hostid === deviceId);
        if (device?.metrics) setMetrics(device.metrics);
      });
    }

    return () => {
      if (socket) {
        socket.emit('unsubscribe:device', deviceId);
        socket.off('metrics:update');
      }
    };
  }, [deviceId, socket]);

  return { metrics, loading };
}