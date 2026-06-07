const axios    = require("axios");
const Bottleneck = require("bottleneck");
require("dotenv").config();

const ZABBIX_URL  = process.env.ZABBIX_URL;
const ZABBIX_USER = process.env.ZABBIX_USER;
const ZABBIX_PASS = process.env.ZABBIX_PASSWORD;

// ─────────────────────────────────────────────
// LIMITER — max 4 requêtes Zabbix en parallèle
// minTime : délai minimum entre chaque slot (ms)
// ─────────────────────────────────────────────
const limiter = new Bottleneck({ maxConcurrent: 4, minTime: 100 });

let authToken    = null;
let loginPromise = null;
let callCount    = 0;   // compteur global pour tracer les rafales

// ─────────────────────────────────────────────
// LOGGER INTERNE
// ─────────────────────────────────────────────
// ─────────────────────────────────────────────
// LOGGER INTERNE
// niveaux : debug | info | warn | error
// Configurable via LOG_LEVEL dans .env
// ─────────────────────────────────────────────
const LOG_LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const CURRENT_LEVEL = LOG_LEVELS[process.env.LOG_LEVEL] ?? LOG_LEVELS.info;

function log(level, context, message) {
  if ((LOG_LEVELS[level] ?? 0) < CURRENT_LEVEL) return;
  const ts = new Date().toISOString().substring(11, 23);
  const prefix = {
    info:  `✅ [${ts}]`,
    warn:  `⚠️  [${ts}]`,
    error: `❌ [${ts}]`,
    debug: `🔍 [${ts}]`,
  }[level] || `   [${ts}]`;
  console.log(`${prefix} [${context}] ${message}`);
}

// ─────────────────────────────────────────────
// LOGIN  (singleton strict)
// ─────────────────────────────────────────────
async function login() {
  if (authToken)    return authToken;
  if (loginPromise) {
    log("debug", "login", "Login déjà en cours — en attente du token existant");
    return loginPromise;
  }

  log("debug", "login", `Tentative de connexion → ${ZABBIX_URL}`);

  loginPromise = (async () => {
    const res = await axios.post(ZABBIX_URL, {
      jsonrpc: "2.0",
      method:  "user.login",
      params:  { username: ZABBIX_USER, password: ZABBIX_PASS },
      id:      1,
    });

    if (res.data.error) {
      const msg = res.data.error.data || JSON.stringify(res.data.error);
      throw new Error(`Zabbix login erreur: ${msg}`);
    }
    if (!res.data.result) {
      throw new Error("Zabbix login: token vide dans la réponse");
    }

    authToken = res.data.result;
    log("info", "login", `Connecté — token: ${authToken.substring(0, 8)}...`);
    return authToken;
  })()
    .catch((err) => {
      log("error", "login", err.message);
      throw err;
    })
    .finally(() => {
      loginPromise = null;
    });

  return loginPromise;
}

// ─────────────────────────────────────────────
// CALL  — via Bottleneck + retry unique
// ─────────────────────────────────────────────
async function call(method, params = {}, retry = true) {
  return limiter.schedule(async () => {
    if (!authToken) await login();

    const id = ++callCount;
    log("debug", "call", `#${id} → ${method}`);

    let res;
    try {
      res = await axios.post(ZABBIX_URL, {
        jsonrpc: "2.0", method, params, auth: authToken, id,
      });
    } catch (httpErr) {
      log("error", "call", `#${id} ${method} — erreur HTTP: ${httpErr.message}`);
      throw httpErr;
    }

    if (res.data.error) {
      const code    = res.data.error.code;
      const errData = res.data.error.data || "";
      const errMsg  = errData || `code ${code}`;

      const isSession =
        code === -32602 ||
        errData.includes("Not authorised") ||
        errData.includes("session");

      const isTooMany = errData.includes("Too many connections");

      if (retry && (isSession || isTooMany)) {
        const reason = isTooMany ? "trop de connexions" : "session expirée";
        log("warn", "call", `#${id} ${method} — ${reason}, reconnexion dans 2 s…`);
        authToken = null;
        await new Promise((r) => setTimeout(r, 2000));
        await login();
        log("debug", "call", `#${id} ${method} — retry après reconnexion`);
        return call(method, params, false);
      }

      log("error", "call", `#${id} ${method} — erreur Zabbix: ${errMsg}`);
      throw new Error(errMsg || `Zabbix error code ${code}`);
    }

    log("debug", "call", `#${id} ← ${method} OK`);
    return res.data.result;
  });
}

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function resolveType(groupName, hostName) {
  const g = (groupName || "").toLowerCase();
  const n = (hostName  || "").toLowerCase();
  if (n.includes("mikrotik") || n.includes("cisco") || n.includes("router")) return "Routeur";
  if (n.includes("switch")   || n.includes("sw-"))                           return "Switch";
  if (g.includes("windows")  || n.includes("windows"))                       return "Poste";
  if (g.includes("linux"))                                                    return "Serveur";
  return "Serveur";
}

// ─────────────────────────────────────────────
// TYPE D'INTERFACE (snmp | agent)
// ─────────────────────────────────────────────
async function getHostInterfaceType(hostid) {
  const ifaces = await call("hostinterface.get", {
    output:  ["type"],
    hostids: [hostid],
  });
  const type = ifaces.some((i) => i.type === "2") ? "snmp" : "agent";
  log("debug", "getHostInterfaceType", `hostid=${hostid} → ${type}`);
  return type;
}

// ─────────────────────────────────────────────
// MACROS SSH/RDP
// ─────────────────────────────────────────────
async function getHostMacros(hostid) {
  try {
    const macros = await call("usermacro.get", {
      output:  ["macro", "value"],
      hostids: [hostid],
    });

    const map = {};
    macros.forEach((m) => { map[m.macro] = m.value; });

    const result = {
      sshUser:    map["{$SSH_USER}"]    || null,
      sshPass:    map["{$SSH_PASS}"]    || null,
      sshPort:    parseInt(map["{$SSH_PORT}"] || "22"),
      rdpEnabled: map["{$RDP_ENABLED}"] === "1",
      rdpUser:    map["{$RDP_USER}"]    || map["{$SSH_USER}"] || null,
      rdpPass:    map["{$RDP_PASS}"]    || map["{$SSH_PASS}"] || null,
      rdpPort:    parseInt(map["{$RDP_PORT}"] || "3389"),
    };

    log("debug", "getHostMacros", `hostid=${hostid} — ssh=${result.sshUser ?? "none"} rdp=${result.rdpEnabled}`);
    return result;
  } catch (err) {
    log("warn", "getHostMacros", `hostid=${hostid} — ${err.message} (valeurs par défaut utilisées)`);
    return {
      sshUser: null, sshPass: null, sshPort: 22,
      rdpEnabled: false, rdpUser: null, rdpPass: null, rdpPort: 3389,
    };
  }
}

// ─────────────────────────────────────────────
// HOST.GET — liste des équipements
// ─────────────────────────────────────────────
async function getAllDevices() {
  log("info", "getAllDevices", "Chargement des hôtes + interfaces…");

  const [hosts, interfaces] = await Promise.all([
    call("host.get", {
      output:           ["hostid", "name", "status"],
      selectInterfaces: ["ip"],
      selectGroups:     ["name"],
    }),
    call("hostinterface.get", {
      output: ["hostid", "ip", "available", "type"],
    }),
  ]);

  log("info", "getAllDevices", `${hosts.length} hôtes récupérés — chargement des macros…`);

  const ifaceByHost = {};
  interfaces.forEach((i) => {
    if (!i.ip.includes("{#")) {
      if (!ifaceByHost[i.hostid] || i.type === "2") {
        ifaceByHost[i.hostid] = i;
      }
    }
  });

  // Macros séquentielles par batch de 4 pour ne pas saturer Zabbix
  const macrosAll = await Promise.all(
    hosts.map((h) => getHostMacros(h.hostid))
  );

  log("info", "getAllDevices", `Macros chargées — construction de la liste finale`);

  return hosts.map((h, idx) => {
    const iface          = ifaceByHost[h.hostid];
    const agentAvailable = iface?.available;
    const macros         = macrosAll[idx];

    let status;
    if (h.status !== "0")            status = "offline";
    else if (agentAvailable === "2") status = "offline";
    else if (agentAvailable === "1") status = "online";
    else                             status = "unknown";

    return {
      id:        h.hostid,
      hostid:    h.hostid,
      name:      h.name,
      ip:        iface?.ip || h.interfaces?.[0]?.ip || "—",
      type:      resolveType(h.groups?.[0]?.name, h.name),
      ifaceType: iface?.type === "2" ? "snmp" : "agent",
      status,
      ssh: macros.sshUser ? {
        username: macros.sshUser,
        password: macros.sshPass,
        port:     macros.sshPort,
      } : null,
      rdp: macros.rdpEnabled ? {
        username: macros.rdpUser,
        password: macros.rdpPass,
        port:     macros.rdpPort,
      } : null,
      interfaces: h.interfaces,
      groups:     h.groups,
    };
  });
}

// ─────────────────────────────────────────────
// MÉTRIQUES
// ─────────────────────────────────────────────
async function getDeviceMetrics(hostid) {
  log("debug", "getDeviceMetrics", `hostid=${hostid}`);
  const ifaceType = await getHostInterfaceType(hostid);
  const items     = await call("item.get", {
    output:  ["name", "key_", "lastvalue", "units"],
    hostids: [hostid],
    limit:   200,
  });

  const metrics = { cpu: 0, ram: 0, disk: 0, network: 0 };

  if (ifaceType === "snmp") {
    items.forEach((item) => {
      const name = item.name;
      const val  = parseFloat(parseFloat(item.lastvalue).toFixed(2)) || 0;
      if (name.includes("CPU utilization"))                             metrics.cpu     = Math.max(metrics.cpu, val);
      if (name === "Memory utilization")                                metrics.ram     = val;
      if (name.includes("Space utilization") && metrics.disk === 0)    metrics.disk    = val;
      if (name.includes("Bits received")     && metrics.network === 0) metrics.network = val;
    });
  } else {
    items.forEach((item) => {
      const name = item.name;
      const val  = parseFloat(parseFloat(item.lastvalue).toFixed(2)) || 0;
      if (name === "CPU utilization")                                           metrics.cpu     = val;
      if (name === "Memory utilization")                                        metrics.ram     = val;
      if (name === "FS [/]: Space: Used, in %")                                 metrics.disk    = val;
      if (/^FS \[.\:?\]: Space: Used, in %$/.test(name) && metrics.disk === 0) metrics.disk    = val;
      if (name.includes("Bits received"))                                       metrics.network = val;
    });
  }

  log("debug", "getDeviceMetrics", `hostid=${hostid} → cpu=${metrics.cpu}% ram=${metrics.ram}% disk=${metrics.disk}%`);
  return metrics;
}

// ─────────────────────────────────────────────
// ALERTS
// ─────────────────────────────────────────────
async function getAlerts() {
  log("debug", "getAlerts", "Récupération des alertes actives");
  const triggers = await call("trigger.get", {
    output:            ["triggerid", "description", "priority", "lastchange"],
    selectHosts:       ["name"],
    only_true:         true,
    expandDescription: true,
    sortfield:         "lastchange",
    sortorder:         "DESC",
    limit:             50,
  });
  log("info", "getAlerts", `${triggers.length} alerte(s) active(s)`);
  return triggers;
}

// ─────────────────────────────────────────────
// DEVICE DETAILS
// ─────────────────────────────────────────────
async function getDeviceDetails(hostid) {
  log("debug", "getDeviceDetails", `hostid=${hostid}`);

  const hosts = await call("host.get", {
    output:           ["hostid", "name", "status", "description"],
    hostids:          [hostid],
    selectInterfaces: ["ip", "type", "port"],
    selectGroups:     ["name"],
    selectInventory:  ["os", "vendor", "model", "serialno_a", "location"],
  });

  if (!hosts || hosts.length === 0) {
    log("warn", "getDeviceDetails", `hostid=${hostid} — hôte introuvable dans Zabbix`);
    return null;
  }

  const h         = hosts[0];
  const ifaceType = await getHostInterfaceType(hostid);

  const [metrics, sysItems] = await Promise.all([
    getDeviceMetrics(hostid),
    call("item.get", {
      output:  ["name", "key_", "lastvalue"],
      hostids: [hostid],
      limit:   200,
    }),
  ]);

  let totalRam  = 0;
  let totalDisk = 0;
  let uptime    = "—";
  let lastSeen  = new Date().toISOString();
  let osName    = h.inventory?.os    || "—";
  let model     = h.inventory?.model || "—";

  sysItems.forEach((item) => {
    const name = item.name;
    const val  = item.lastvalue;

    if (name === "Total memory")
      totalRam = parseFloat((val / 1024 / 1024 / 1024).toFixed(1));

    if (name === "FS [/]: Space: Total")
      totalDisk = parseFloat((val / 1024 / 1024 / 1024).toFixed(1));

    if (name === "System uptime") {
      const secs = parseInt(val);
      const days = Math.floor(secs / 86400);
      const hrs  = Math.floor((secs % 86400) / 3600);
      const mins = Math.floor((secs % 3600) / 60);
      uptime = `${days}j ${hrs}:${String(mins).padStart(2, "0")}`;
    }

    if (name === "System boot time")
      lastSeen = new Date(parseInt(val) * 1000).toISOString();

    if (name === "Hardware model name" && val) model  = val;
    if (name === "Operating system"    && val) osName = val;

    if (name === "Total memory" && ifaceType === "snmp")
      totalRam = parseFloat((parseInt(val) / 1024 / 1024 / 1024).toFixed(1));

    if (name.includes("Total space") && ifaceType === "snmp" && totalDisk === 0)
      totalDisk = parseFloat((parseInt(val) / 1024 / 1024 / 1024).toFixed(1));

    if (name === "Uptime (hardware)" && ifaceType === "snmp") {
      const secs = parseInt(val) / 100;
      const days = Math.floor(secs / 86400);
      const hrs  = Math.floor((secs % 86400) / 3600);
      const mins = Math.floor((secs % 3600) / 60);
      uptime = `${days}j ${hrs}:${String(mins).padStart(2, "0")}`;
    }

    if (name === "System name" && ifaceType === "snmp" && osName === "—")
      osName = val;
  });

  log("info", "getDeviceDetails", `hostid=${hostid} "${h.name}" — os=${osName} ram=${totalRam}GB uptime=${uptime}`);

  return {
    id:          h.hostid,
    hostid:      h.hostid,
    name:        h.name,
    ip:          h.interfaces?.[0]?.ip || "—",
    type:        h.groups?.[0]?.name   || "Serveur",
    ifaceType,
    status:      h.status === "0" ? "online" : "offline",
    description: h.description || "",
    os:          osName,
    vendor:      h.inventory?.vendor   || "—",
    model,
    location:    h.inventory?.location || "—",
    totalRam,
    totalDisk,
    uptime,
    lastSeen,
    metrics,
  };
}

// ─────────────────────────────────────────────
// METRICS HISTORY
// ─────────────────────────────────────────────
async function getDeviceMetricsHistory(hostid, hours = 24) {
  log("debug", "getDeviceMetricsHistory", `hostid=${hostid} période=${hours}h`);

  const timeFrom  = Math.floor(Date.now() / 1000) - hours * 3600;
  const ifaceType = await getHostInterfaceType(hostid);

  let cpuKey, ramKey, diskKey;
  if (ifaceType === "snmp") {
    cpuKey  = "system.cpu.util[hrProcessorLoad.1]";
    ramKey  = "vm.memory.util[memoryUsedPercentage.Memory]";
    diskKey = "vfs.fs.pused[hrStorageSize.131072]";
  } else {
    cpuKey  = "system.cpu.util";
    ramKey  = "vm.memory.utilization";
    diskKey = "vfs.fs.dependent.size[/,pused]";
  }

  const [cpuItems, ramItems, diskItems] = await Promise.all([
    call("item.get", { output: ["itemid"], hostids: [hostid], filter: { key_: cpuKey  } }),
    call("item.get", { output: ["itemid"], hostids: [hostid], filter: { key_: ramKey  } }),
    call("item.get", { output: ["itemid"], hostids: [hostid], filter: { key_: diskKey } }),
  ]);

  const getCpuItemFallback = async () => {
    if (cpuItems?.length) return cpuItems;
    log("warn", "getDeviceMetricsHistory", `hostid=${hostid} — clé CPU exacte introuvable, fallback search`);
    return call("item.get", { output: ["itemid"], hostids: [hostid], search: { key_: "system.cpu.util" } });
  };
  const getDiskItemFallback = async () => {
    if (diskItems?.length) return diskItems;
    log("warn", "getDeviceMetricsHistory", `hostid=${hostid} — clé disk exacte introuvable, fallback search`);
    return call("item.get", { output: ["itemid"], hostids: [hostid], search: { key_: "vfs.fs.pused" } });
  };

  const [cpuResolved, diskResolved] = await Promise.all([
    getCpuItemFallback(),
    getDiskItemFallback(),
  ]);

  if (!cpuResolved?.length) {
    log("warn", "getDeviceMetricsHistory", `hostid=${hostid} — aucun item CPU trouvé, historique vide retourné`);
    return { deviceId: hostid, period: `${hours}h`, history: [] };
  }

  const cpuItemid  = cpuResolved[0].itemid;
  const ramItemid  = ramItems?.[0]?.itemid;
  const diskItemid = diskResolved?.[0]?.itemid;

  log("debug", "getDeviceMetricsHistory", `hostid=${hostid} items: cpu=${cpuItemid} ram=${ramItemid ?? "—"} disk=${diskItemid ?? "—"}`);

  const histParams = (itemid) => ({
    output:    "extend",
    history:   0,
    itemids:   [itemid],
    time_from: timeFrom,
    limit:     500,
    sortfield: "clock",
    sortorder: "ASC",
  });

  const [cpuHistory, ramHistory, diskHistory] = await Promise.all([
    call("history.get", histParams(cpuItemid)),
    ramItemid  ? call("history.get", histParams(ramItemid))  : Promise.resolve([]),
    diskItemid ? call("history.get", histParams(diskItemid)) : Promise.resolve([]),
  ]);

  log("info", "getDeviceMetricsHistory", `hostid=${hostid} — ${cpuHistory.length} points CPU sur ${hours}h`);

  const ramByMinute  = {};
  const diskByMinute = {};
  ramHistory.forEach( (h) => { ramByMinute[Math.floor(h.clock / 60)]  = parseFloat(h.value); });
  diskHistory.forEach((h) => { diskByMinute[Math.floor(h.clock / 60)] = parseFloat(h.value); });

  return {
    deviceId: hostid,
    period:   `${hours}h`,
    history:  cpuHistory.map((h) => {
      const min = Math.floor(parseInt(h.clock) / 60);
      return {
        timestamp: new Date(parseInt(h.clock) * 1000).toISOString(),
        cpu:  parseFloat(h.value),
        ram:  ramByMinute[min]  ?? 0,
        disk: diskByMinute[min] ?? 0,
        temp: 0,
      };
    }),
  };
}

// ─────────────────────────────────────────────
// NETWORK INTERFACES
// ─────────────────────────────────────────────
async function getDeviceNetworkInterfaces(hostid) {
  log("debug", "getDeviceNetworkInterfaces", `hostid=${hostid}`);

  const [interfaces, netItems] = await Promise.all([
    call("hostinterface.get", { output: "extend", hostids: [hostid] }),
    call("item.get", {
      output:               ["name", "lastvalue"],
      hostids:              [hostid],
      search:               { name: "Interface" },
      searchCaseInsensitive: true,
    }),
  ]);

  const ifaceStats = {};
  netItems.forEach((item) => {
    const match = item.name.match(/Interface (\S+)\(\)/);
    if (!match) return;
    const name = match[1];
    if (!ifaceStats[name]) ifaceStats[name] = {};
    if (item.name.includes("Bits received"))                ifaceStats[name].bitsIn    = parseFloat(item.lastvalue);
    if (item.name.includes("Bits sent"))                    ifaceStats[name].bitsOut   = parseFloat(item.lastvalue);
    if (item.name.includes("Inbound packets with errors"))  ifaceStats[name].errorsIn  = parseFloat(item.lastvalue);
    if (item.name.includes("Outbound packets with errors")) ifaceStats[name].errorsOut = parseFloat(item.lastvalue);
    if (item.name.includes("Inbound packets discarded"))    ifaceStats[name].dropsIn   = parseFloat(item.lastvalue);
    if (item.name.includes("Outbound packets discarded"))   ifaceStats[name].dropsOut  = parseFloat(item.lastvalue);
  });

  log("info", "getDeviceNetworkInterfaces", `hostid=${hostid} — ${interfaces.length} interface(s), ${Object.keys(ifaceStats).length} stats trouvées`);

  const now = new Date().toISOString();

  return {
    deviceId: hostid,
    interfaces: interfaces.map((i) => ({
      name:   i.ip,
      ip:     i.ip,
      port:   i.port,
      type:   i.type === "1" ? "Agent" : i.type === "2" ? "SNMP" : "Autre",
      main:   i.main === "1",
      status: "up",
      stats:  ifaceStats[i.ip] || {},
    })),
    currentStats: Object.entries(ifaceStats).map(([name, stats]) => ({
      timestamp:  now,
      interface:  name,
      networkIn:  stats.bitsIn  || 0,
      networkOut: stats.bitsOut || 0,
    })),
    connections: [],
  };
}

// ─────────────────────────────────────────────
// PROCESSES
// ─────────────────────────────────────────────
async function getDeviceProcesses(hostid) {
  log("debug", "getDeviceProcesses", `hostid=${hostid}`);

  const [cpuItems, ramItems, countItems] = await Promise.all([
    call("item.get", { output: ["lastvalue"], hostids: [hostid], search: { key_: "proc.top.cpu" } }),
    call("item.get", { output: ["lastvalue"], hostids: [hostid], search: { key_: "proc.top.ram" } }),
    call("item.get", { output: ["lastvalue"], hostids: [hostid], search: { name: "Number of processes" } }),
  ]);

  if (!cpuItems.length && !ramItems.length) {
    log("warn", "getDeviceProcesses", `hostid=${hostid} — aucun item proc.top.cpu / proc.top.ram trouvé (UserParameter configuré ?)`);
  }

  const procMap = {};

  (cpuItems[0]?.lastvalue || "").split("\n").filter(Boolean).forEach((line) => {
    const [name, user, cpu, ram, pid, starttime] = line.split("|");
    if (!name) return;
    procMap[name] = {
      name, user: user || "—", cpu: parseFloat(cpu) || 0,
      ram: parseFloat(ram) || 0, memoryMB: 0,
      pid: pid?.trim() || "—", startTime: starttime?.trim() || null,
    };
  });

  (ramItems[0]?.lastvalue || "").split("\n").filter(Boolean).forEach((line) => {
    const [name, user, cpu, ram, mb, pid, starttime] = line.split("|");
    if (!name) return;
    const ramVal = parseFloat(ram) || 0;
    const ramMB  = parseInt(mb)    || 0;
    if (procMap[name]) {
      procMap[name].memoryMB = ramMB;
      procMap[name].ram      = ramVal;
      if (!procMap[name].pid || procMap[name].pid === "—") procMap[name].pid = pid?.trim() || "—";
      if (!procMap[name].startTime) procMap[name].startTime = starttime?.trim() || null;
    } else {
      procMap[name] = {
        name, user: user || "—", cpu: parseFloat(cpu) || 0,
        ram: ramVal, memoryMB: ramMB,
        pid: pid?.trim() || "—", startTime: starttime?.trim() || null,
      };
    }
  });

  const processes = Object.values(procMap)
    .sort((a, b) => b.cpu - a.cpu)
    .map((p) => ({
      name:      p.name,
      user:      p.user,
      cpu:       p.cpu,
      ram:       p.ram,
      memory:    p.ram,
      memoryMB:  p.memoryMB,
      pid:       p.pid,
      startTime: p.startTime,
      threads:   1,
      status:    "running",
      openFiles: 0,
      command:   p.name,
    }));

  log("info", "getDeviceProcesses", `hostid=${hostid} — ${processes.length} processus, total=${countItems[0]?.lastvalue ?? "?"}`);

  return {
    deviceId: hostid,
    processes,
    summary: {
      total:    parseInt(countItems[0]?.lastvalue) || processes.length,
      running:  processes.length,
      sleeping: 0,
      stopped:  0,
      zombie:   0,
    },
  };
}

// ─────────────────────────────────────────────
// INCIDENTS
// ─────────────────────────────────────────────
async function getDeviceIncidents(hostid) {
  log("debug", "getDeviceIncidents", `hostid=${hostid}`);

  const triggers = await call("trigger.get", {
    output:            ["triggerid", "description", "priority", "lastchange", "value"],
    hostids:           [hostid],
    expandDescription: true,
    sortfield:         "lastchange",
    sortorder:         "DESC",
    limit:             50,
  });

  const incidents = triggers.map((t) => ({
    id:          t.triggerid,
    type:        t.description,
    severity:    t.priority >= 4 ? "critical" : t.priority >= 2 ? "warning" : "info",
    description: t.description,
    timestamp:   new Date(t.lastchange * 1000).toISOString(),
    status:      t.value === "1" ? "active" : "resolved",
  }));

  const active = incidents.filter((i) => i.status === "active").length;
  log("info", "getDeviceIncidents", `hostid=${hostid} — ${incidents.length} incident(s) dont ${active} actif(s)`);

  return {
    deviceId: hostid,
    incidents,
    summary: {
      total:    incidents.length,
      active,
      resolved: incidents.filter((i) => i.status === "resolved").length,
      critical: incidents.filter((i) => i.severity === "critical").length,
      warning:  incidents.filter((i) => i.severity === "warning").length,
      info:     incidents.filter((i) => i.severity === "info").length,
    },
  };
}

// ─────────────────────────────────────────────
// NETWORK DEVICE DETAILS (Switch / Routeur SNMP)
// ─────────────────────────────────────────────
async function getNetworkDeviceDetails(hostid) {
  log("debug", "getNetworkDeviceDetails", `hostid=${hostid}`);

  const items = await call("item.get", {
    output:  ["name", "key_", "lastvalue"],
    hostids: [hostid],
    limit:   500,
  });

  log("debug", "getNetworkDeviceDetails", `hostid=${hostid} — ${items.length} items récupérés`);

  const ifaceMap = {};

  items.forEach((item) => {
    const n   = item.name;
    const val = item.lastvalue;
    const match = n.match(/^Interface ([^:]+):/);
    if (!match) return;
    const iname = match[1].trim();
    if (!ifaceMap[iname]) {
      ifaceMap[iname] = {
        name: iname, status: "unknown",
        speed: 0, inBps: 0, outBps: 0,
        inErrors: 0, outErrors: 0,
        inDiscards: 0, outDiscards: 0,
        description: "", ip: "",
      };
    }
    const i = ifaceMap[iname];
    if (n.includes("Operational status"))           i.status      = val === "1" ? "up" : "down";
    if (n.includes("Speed"))                        i.speed       = parseInt(val) || 0;
    if (n.includes("Bits received"))                i.inBps       = parseFloat(val) || 0;
    if (n.includes("Bits sent"))                    i.outBps      = parseFloat(val) || 0;
    if (n.includes("Inbound packets with errors"))  i.inErrors    = parseInt(val)   || 0;
    if (n.includes("Outbound packets with errors")) i.outErrors   = parseInt(val)   || 0;
    if (n.includes("Inbound packets discarded"))    i.inDiscards  = parseInt(val)   || 0;
    if (n.includes("Outbound packets discarded"))   i.outDiscards = parseInt(val)   || 0;
    if (n.includes("Interface description"))        i.description = val || "";
    if (n.includes("IP address"))                   i.ip          = val || "";
  });

  let interfaces = Object.values(ifaceMap);

  if (interfaces.length === 0) {
    log("warn", "getNetworkDeviceDetails", `hostid=${hostid} — aucune interface SNMP trouvée, fallback hostinterface.get`);
    const rawIfaces = await call("hostinterface.get", {
      output:  ["ip", "port", "type", "available"],
      hostids: [hostid],
    });
    interfaces = rawIfaces.map((i) => ({
      name:        i.ip || "—",
      ip:          i.ip || "",
      status:      i.available === "1" ? "up" : i.available === "2" ? "down" : "unknown",
      speed:       0, inBps: 0, outBps: 0,
      inErrors:    0, outErrors: 0,
      inDiscards:  0, outDiscards: 0,
      description: i.type === "2" ? "SNMP" : "Agent",
    }));
  }

  const routeItems = items.filter((it) =>
    it.name.toLowerCase().includes("route") ||
    it.key_.includes("ipRouteNextHop") ||
    it.key_.includes("iproute")
  );

  const routeMap = {};
  routeItems.forEach((it) => {
    const destMatch = it.key_.match(/\[([^\]]+)\]/);
    const dest      = destMatch ? destMatch[1] : it.name;
    if (!routeMap[dest]) routeMap[dest] = { destination: dest, gateway: "—", interface: "—", metric: 0, type: "static" };
    if (it.name.includes("Next hop") || it.key_.includes("NextHop")) routeMap[dest].gateway = it.lastvalue;
    if (it.name.includes("metric")   || it.key_.includes("Metric"))  routeMap[dest].metric  = parseInt(it.lastvalue) || 0;
    if (it.name.includes("type"))                                      routeMap[dest].type    = it.lastvalue;
  });

  const routes = Object.values(routeMap);

  let cpuUsage = 0;
  let ramUsage = 0;
  let ramTotal = 0;

  items.forEach((it) => {
    const n   = it.name;
    const val = parseFloat(it.lastvalue) || 0;
    if (n.includes("CPU utilization"))                                cpuUsage = parseFloat(Math.max(cpuUsage, val).toFixed(1));
    if (n === "Memory utilization")                                   ramUsage = parseFloat(val.toFixed(1));
    if (n.includes("Total memory") || n.includes("Memory total"))    ramTotal = val;
  });

  const diagnostics = [];

  interfaces.forEach((iface) => {
    if (iface.status === "down" && iface.description !== "SNMP") {
      diagnostics.push({
        level: "critical",
        title: `Interface ${iface.name} — DOWN`,
        detail: `L'interface est inactive. Vérifier le câble, la configuration ou l'équipement distant.`,
        interface: iface.name,
      });
    }
    const totalErrors = iface.inErrors + iface.outErrors;
    if (totalErrors > 100) {
      diagnostics.push({
        level:  totalErrors > 1000 ? "critical" : "warning",
        title:  `Interface ${iface.name} — ${totalErrors} erreurs`,
        detail: `${iface.inErrors} erreurs entrants, ${iface.outErrors} sortants. Câble défaillant ou négociation de vitesse incorrecte probable.`,
        interface: iface.name,
      });
    }
    if (iface.speed > 0) {
      const inPct  = Math.round((iface.inBps  / iface.speed) * 100);
      const outPct = Math.round((iface.outBps / iface.speed) * 100);
      const maxPct = Math.max(inPct, outPct);
      if (maxPct >= 80) {
        diagnostics.push({
          level:  maxPct >= 95 ? "critical" : "warning",
          title:  `Interface ${iface.name} — saturation ${maxPct}%`,
          detail: `Trafic ${maxPct}% de la capacité nominale (${Math.round(iface.speed / 1e6)} Mbps). Envisager agrégation LACP ou mise à niveau.`,
          interface: iface.name,
          usage:  maxPct,
        });
      }
    }
    const totalDiscards = iface.inDiscards + iface.outDiscards;
    if (totalDiscards > 50) {
      diagnostics.push({
        level:  "warning",
        title:  `Interface ${iface.name} — ${totalDiscards} paquets perdus`,
        detail: `File d'attente saturée ou QoS mal configurée. Vérifier les politiques de trafic.`,
        interface: iface.name,
      });
    }
  });

  if (cpuUsage >= 80) {
    diagnostics.push({
      level:  cpuUsage >= 95 ? "critical" : "warning",
      title:  `CPU switch — ${cpuUsage}%`,
      detail: `Charge élevée sur le processeur du switch. Vérifier les ACL, le STP, ou un storm de broadcast.`,
    });
  }

  const downIfaces = new Set(interfaces.filter((i) => i.status === "down").map((i) => i.name));
  routes.forEach((r) => {
    if (downIfaces.has(r.interface)) {
      diagnostics.push({
        level:  "critical",
        title:  `Route ${r.destination} — inaccessible`,
        detail: `Le prochain saut passe par ${r.interface} qui est DOWN. Les hôtes de ce réseau sont isolés.`,
      });
    }
  });

  log("info", "getNetworkDeviceDetails",
    `hostid=${hostid} — ${interfaces.length} iface(s), ${routes.length} route(s), ${diagnostics.length} diagnostic(s), cpu=${cpuUsage}%`
  );

  return {
    deviceId:    hostid,
    deviceType:  "snmp",
    interfaces,
    routes,
    diagnostics,
    summary: {
      cpuUsage,
      ramUsage,
      ramTotal,
      portsTotal:  interfaces.length,
      portsUp:     interfaces.filter((i) => i.status === "up").length,
      portsDown:   interfaces.filter((i) => i.status === "down").length,
      errorCount:  diagnostics.filter((d) => d.level === "critical").length,
      warnCount:   diagnostics.filter((d) => d.level === "warning").length,
    },
  };
}

// ─────────────────────────────────────────────
// EXPORTS
// ─────────────────────────────────────────────
module.exports = {
  login,
  call,
  getHostMacros,
  getAllDevices,
  getDeviceMetrics,
  getAlerts,
  getDeviceDetails,
  getDeviceMetricsHistory,
  getDeviceNetworkInterfaces,
  getDeviceProcesses,
  getDeviceIncidents,
  getNetworkDeviceDetails,
  getHostInterfaceType,
};