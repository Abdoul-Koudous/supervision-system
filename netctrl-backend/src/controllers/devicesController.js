const zabbix = require("../config/zabbixSimulator");

exports.getDevices = async (req, res) => {
  try {
    const hosts = await zabbix.call("host.get", {});

    if (!hosts) return res.status(500).json({ error: "Zabbix indisponible" });

    const devices = hosts.map(h => ({
      id:     h.hostid,
      name:   h.name,
      ip:     h.interfaces?.[0]?.ip || "—",
      type:   h.groups?.[0]?.name   || "Serveur",
      status: h.status === "0" ? "online" : "offline",
    }));

    res.json(devices);
  } catch (err) {
    console.error("getDevices erreur :", err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.getDevice = async (req, res) => {
  try {
    const hosts = await zabbix.call("host.get", {});

    if (!hosts) return res.status(500).json({ error: "Zabbix indisponible" });

    const host = hosts.find(h => h.hostid === req.params.id);

    if (!host) return res.status(404).json({ error: "Device introuvable" });

    res.json({
      id:     host.hostid,
      name:   host.name,
      ip:     host.interfaces?.[0]?.ip || "—",
      type:   host.groups?.[0]?.name   || "Serveur",
      status: host.status === "0" ? "online" : "offline",
    });
  } catch (err) {
    console.error("getDevice erreur :", err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.getDeviceMetrics = async (req, res) => {
  try {
    const items = await zabbix.call("item.get", {
      hostids: [req.params.id],
    });

    if (!items) return res.status(500).json({ error: "Zabbix indisponible" });

    // Transformer en format utilisable
    const metrics = {};
    items.forEach(item => {
      if (item.name.includes("CPU"))     metrics.cpu     = parseFloat(item.lastvalue);
      if (item.name.includes("Memory"))  metrics.ram     = parseFloat(item.lastvalue);
      if (item.name.includes("Disk"))    metrics.disk    = parseFloat(item.lastvalue);
      if (item.name.includes("Network")) metrics.network = parseFloat(item.lastvalue);
    });

    res.json(metrics);
  } catch (err) {
    console.error("getDeviceMetrics erreur :", err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
};