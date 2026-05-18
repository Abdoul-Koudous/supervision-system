const zabbix = require("../config/zabbix");

function initSocketService(io) {
  io.on("connection", (socket) => {
    console.log(`✅ Client connecté : ${socket.id}`);

    // Envoyer les métriques toutes les 5 secondes
    const interval = setInterval(async () => {
      try {
        const hosts = await zabbix.call("host.get", {
          output: ["hostid", "name", "status"],
          selectInterfaces: ["ip"],
        });

        if (hosts) {
          socket.emit("devices_update", hosts);
        }

        // Métriques globales simulées en attendant Zabbix
        socket.emit("metrics_update", {
          cpu:     Math.random() * 100,
          ram:     Math.random() * 100,
          disk:    Math.random() * 100,
          network: Math.random() * 200,
        });

      } catch (err) {
        console.error("Socket erreur :", err.message);
      }
    }, 5000);

    socket.on("disconnect", () => {
      clearInterval(interval);
      console.log(`❌ Client déconnecté : ${socket.id}`);
    });
  });
}

module.exports = { initSocketService };