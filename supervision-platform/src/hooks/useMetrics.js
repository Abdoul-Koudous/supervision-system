import { useState, useEffect } from "react";
import useSocket from "./useSocket";

export default function useMetrics() {
  const [metrics, setMetrics] = useState({
    cpu: 0, ram: 0, disk: 0, network: 0
  });
  const socket = useSocket();

  useEffect(() => {
    if (!socket) return;

    socket.on("metrics_update", (data) => {
      setMetrics(data);
    });

    return () => {
      socket.off("metrics_update");
    };
  }, [socket]);

  return metrics;
}