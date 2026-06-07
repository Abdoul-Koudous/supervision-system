const zabbix = require("../config/zabbixConnector");

let io = null;
let metricsInterval = null;

// ─────────────────────────────────────────────
// INIT — appelé depuis server.js
// ─────────────────────────────────────────────
function initSocketService(socketIo) {
  io = socketIo;

  io.on("connection", (socket) => {
    console.log(`🔌 Client connecté : ${socket.id}`);

    socket.on("subscribe:device", (hostid) => {
      console.log(`📡 Subscription device : ${hostid}`);
      socket.join(`device:${hostid}`);
    });

    socket.on("unsubscribe:device", (hostid) => {
      socket.leave(`device:${hostid}`);
    });

    socket.on("disconnect", () => {
      console.log(`❌ Client déconnecté : ${socket.id}`);
    });
  });

  startMetricsBroadcast();
}

// ─────────────────────────────────────────────
// BROADCAST — envoie les métriques toutes les 10s
// ─────────────────────────────────────────────
function startMetricsBroadcast() {
  if (metricsInterval) clearInterval(metricsInterval);

  metricsInterval = setInterval(async () => {
    try {
      // 1. Récupère tous les hosts
      const devices = await zabbix.getAllDevices();

      // 2. Pour chaque device, récupère les métriques UN PAR UN
      const updates = [];
      for (const device of devices) {
        try {
          const metrics = await zabbix.getDeviceMetrics(device.hostid);
          updates.push({ ...device, metrics });
        } catch (err) {
          updates.push({ 
            ...device, 
            metrics: { cpu: 0, ram: 0, disk: 0, network: 0 } 
          });
        }
      }

      // 3. Envoie à tous les clients connectés
      io.emit("metrics:update", {
        timestamp: new Date().toISOString(),
        devices: updates,
      });

      // 4. Envoie aussi par device individuel
      updates.forEach((device) => {
        io.to(`device:${device.hostid}`).emit("device:metrics", {
          hostid: device.hostid,
          metrics: device.metrics,
          timestamp: new Date().toISOString(),
        });
      });

    } catch (err) {
      if (err.code === "ETIMEDOUT" || err.code === "ECONNREFUSED") {
        console.error("⚠️ Zabbix inaccessible — retry dans 30s");
      } else {
        console.error("❌ Broadcast erreur :", err.message);
      }
    }
  }, 10000);

  console.log("📡 WebSocket broadcast démarré (interval: 10s)");
}

// ─────────────────────────────────────────────
// ALERTES — broadcast des alertes Zabbix
// ─────────────────────────────────────────────
async function broadcastAlerts() {
  try {
    const alerts = await zabbix.getAlerts();
    io.emit("alerts:update", {
      timestamp: new Date().toISOString(),
      alerts,
    });
  } catch (err) {
    console.error("❌ Alerts broadcast erreur :", err.message);
  }
}

module.exports = { initSocketService, broadcastAlerts };