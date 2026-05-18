import { useState, useEffect } from "react";
import useSocket from "./useSocket";
import { getAlertsService } from "../api/services/alertsService";

export default function useAlerts() {
  const [alerts, setAlerts]   = useState([]);
  const [loading, setLoading] = useState(true);
  const socket                = useSocket();

  // Charger les alertes initiales depuis le backend
  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const result = await getAlertsService();
        setAlerts(result.data);
      } catch (err) {
        console.error("Erreur chargement alertes :", err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchAlerts();
  }, []);

  // Écouter les nouvelles alertes via Socket.io
  useEffect(() => {
    if (!socket) return;

    // Nouvelle alerte arrivée
    socket.on("new_alert", (alert) => {
      setAlerts(prev => [alert, ...prev]);
    });

    // Alerte mise à jour (reconnue ou résolue)
    socket.on("alert_updated", ({ id, status }) => {
      setAlerts(prev =>
        prev.map(a => a.id === id ? { ...a, status } : a)
      );
    });

    return () => {
      socket.off("new_alert");
      socket.off("alert_updated");
    };
  }, [socket]);

  return { alerts, setAlerts, loading };
}