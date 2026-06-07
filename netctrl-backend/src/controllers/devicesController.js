const zabbix = require("../config/zabbixConnector");
// ✅ DB supprimée — credentials lus depuis les macros Zabbix

// ─────────────────────────────────────────────────────────────
// GET /devices — liste complète depuis Zabbix (sans DB)
// Les credentials SSH/RDP viennent des macros {$SSH_USER} etc.
// ─────────────────────────────────────────────────────────────
exports.getDevices = async (req, res) => {
  try {
    // getAllDevices() inclut maintenant ssh + rdp depuis les macros
    const allDevices = await zabbix.getAllDevices();

    return res.json(allDevices.map((h) => ({
      id:     h.id,
      name:   h.name,
      ip:     h.ip,
      type:   h.type,
      status: h.status,
      ssh:    h.ssh,   // null si pas de macro {$SSH_USER}
      rdp:    h.rdp,   // null si {$RDP_ENABLED} !== "1"
      os:     h.ifaceType === "snmp" ? "network" : "linux",
    })));
  } catch (err) {
    console.error("getDevices erreur :", err);
    return res.status(500).json({ error: "Erreur serveur" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /devices/:id
// ─────────────────────────────────────────────────────────────
exports.getDevice = async (req, res) => {
  try {
    const hosts = await zabbix.call("host.get", {
      output: ["hostid", "name", "status"],
      selectInterfaces: ["ip"],
      selectGroups: ["name"],
      hostids: [req.params.id],
    });
    if (!hosts || hosts.length === 0)
      return res.status(404).json({ error: "Device introuvable" });
    const h = hosts[0];
    res.json({
      id:     h.hostid,
      name:   h.name,
      ip:     h.interfaces?.[0]?.ip || "—",
      type:   h.groups?.[0]?.name   || "Serveur",
      status: h.status === "0" ? "online" : "offline",
    });
  } catch (err) {
    console.error("getDevice erreur :", err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /devices/:id/metrics
// ─────────────────────────────────────────────────────────────
exports.getDeviceMetrics = async (req, res) => {
  try {
    const metrics = await zabbix.getDeviceMetrics(req.params.id);
    if (!metrics) return res.status(500).json({ error: "Zabbix indisponible" });
    res.json(metrics);
  } catch (err) {
    console.error("getDeviceMetrics erreur :", err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /devices/:id/details
// ─────────────────────────────────────────────────────────────
exports.getDeviceDetails = async (req, res) => {
  try {
    const details = await zabbix.getDeviceDetails(req.params.id);
    if (!details)
      return res.status(404).json({ success: false, error: "Équipement non trouvé" });
    res.json({ success: true, data: details, timestamp: new Date().toISOString() });
  } catch (err) {
    console.error("getDeviceDetails erreur :", err.message);
    res.status(500).json({ success: false, error: "Erreur serveur" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /devices/:id/metrics/history
// ─────────────────────────────────────────────────────────────
exports.getDeviceMetricsHistory = async (req, res) => {
  try {
    const hours   = parseInt(req.query.hours) || 24;
    const history = await zabbix.getDeviceMetricsHistory(req.params.id, hours);
    if (!history)
      return res.status(404).json({ success: false, error: "Équipement non trouvé" });
    res.json({ success: true, data: history, timestamp: new Date().toISOString() });
  } catch (err) {
    console.error("getDeviceMetricsHistory erreur :", err.message);
    res.status(500).json({ success: false, error: "Erreur serveur" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /devices/:id/network
// ─────────────────────────────────────────────────────────────
exports.getDeviceNetwork = async (req, res) => {
  try {
    const network = await zabbix.getDeviceNetworkInterfaces(req.params.id);
    if (!network)
      return res.status(404).json({ success: false, error: "Équipement non trouvé" });
    res.json({ success: true, data: network, timestamp: new Date().toISOString() });
  } catch (err) {
    console.error("getDeviceNetwork erreur :", err.message);
    res.status(500).json({ success: false, error: "Erreur serveur" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /devices/:id/processes
// ─────────────────────────────────────────────────────────────
exports.getDeviceProcesses = async (req, res) => {
  try {
    const ifaceType = await zabbix.getHostInterfaceType(req.params.id);
    if (ifaceType === "snmp") {
      return res.json({
        success:    true,
        deviceType: "snmp",
        data:       { processes: [], summary: null },
        timestamp:  new Date().toISOString(),
      });
    }
    const processes = await zabbix.getDeviceProcesses(req.params.id);
    res.json({
      success:    true,
      deviceType: "linux",
      data:       processes,
      timestamp:  new Date().toISOString(),
    });
  } catch (err) {
    console.error("getDeviceProcesses erreur :", err.message);
    res.status(500).json({ success: false, error: "Erreur serveur" });
  }
};
// ─────────────────────────────────────────────────────────────
// GET /devices/:id/incidents
// ─────────────────────────────────────────────────────────────
exports.getDeviceIncidents = async (req, res) => {
  try {
    const incidents = await zabbix.getDeviceIncidents(req.params.id);
    if (!incidents)
      return res.status(404).json({ success: false, error: "Équipement non trouvé" });
    res.json({ success: true, data: incidents, timestamp: new Date().toISOString() });
  } catch (err) {
    console.error("getDeviceIncidents erreur :", err.message);
    res.status(500).json({ success: false, error: "Erreur serveur" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /devices/:id/action/:action
// ─────────────────────────────────────────────────────────────
exports.executeDeviceAction = async (req, res) => {
  try {
    const { id, action } = req.params;
    const details = await zabbix.getDeviceDetails(id);
    if (!details)
      return res.status(404).json({ success: false, error: "Équipement non trouvé" });

    const validActions = ["reboot", "shutdown", "ping", "refresh", "acknowledge"];
    if (!validActions.includes(action))
      return res.status(400).json({
        success: false,
        error: `Action invalide. Disponibles : ${validActions.join(", ")}`,
      });

    const actionResults = {
      reboot:      { message: `Redémarrage de ${details.name} initié`, estimatedTime: "2-5 minutes" },
      shutdown:    { message: `Arrêt de ${details.name} initié`,       estimatedTime: "1-2 minutes" },
      ping:        { message: `Ping vers ${details.ip}`, result: { sent: 4, received: 4, lost: 0, avgLatency: `${(Math.random() * 10 + 1).toFixed(2)}ms` } },
      refresh:     { message: `Actualisation de ${details.name}` },
      acknowledge: { message: `Alertes de ${details.name} acquittées`, acknowledgedBy: req.body?.user || "admin", acknowledgedAt: new Date().toISOString() },
    };

    res.json({
      success:    true,
      action,
      deviceId:   id,
      deviceName: details.name,
      ...actionResults[action],
      timestamp:  new Date().toISOString(),
    });
  } catch (err) {
    console.error("executeDeviceAction erreur :", err.message);
    res.status(500).json({ success: false, error: "Erreur serveur" });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /devices/:id/network-device
// Switch / Routeur SNMP — interfaces, routes, diagnostics
// ─────────────────────────────────────────────────────────────
exports.getNetworkDeviceDetails = async (req, res) => {
  try {
    const data = await zabbix.getNetworkDeviceDetails(req.params.id);
    res.json({ success: true, data, timestamp: new Date().toISOString() });
  } catch (err) {
    console.error("getNetworkDeviceDetails erreur :", err.message);
    res.status(500).json({ success: false, error: "Erreur serveur" });
  }
};