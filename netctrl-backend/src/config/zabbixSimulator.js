/**
 * Simulateur Zabbix fusionné
 * - Conserve call() / login() / generateMetrics() de l'ancien (compatibilité routes existantes)
 * - Ajoute toutes les fonctions DeviceDetail du nouveau (V0)
 * - Hostids et noms alignés sur l'ancien pour éviter les ruptures
 */

// ─────────────────────────────────────────────
// LISTE DES ÉQUIPEMENTS (base commune)
// Noms & hostids = ancien simulateur  ✅
// Détails enrichis = nouveau simulateur ✅
// ─────────────────────────────────────────────
const devices = [
  {
    id: '1',
    hostid: '1',
    name: 'SRV-PRINCIPAL',
    ip: '192.168.1.10',
    type: 'Serveur',
    os: 'Ubuntu 22.04 LTS',
    status: 'online',
    location: 'Salle serveur A - Rack 01',
    description: 'Serveur web principal - Apache/Nginx',
    lastSeen: new Date().toISOString(),
    uptime: '45 jours, 12:34:56',
    vendor: 'Dell',
    model: 'PowerEdge R740',
    serialNumber: 'SRV-WEB-2024-001',
    firmware: '2.12.0',
    cpuModel: 'Intel Xeon Gold 6248R @ 3.0GHz',
    cpuCores: 24,
    totalRam: 64,
    totalDisk: 2000,
    // Compatibilité ancien format (pour call("host.get"))
    interfaces: [{ ip: '192.168.1.10' }],
    groups: [{ name: 'Serveur' }],
  },
  {
    id: '2',
    hostid: '2',
    name: 'SRV-BACKUP',
    ip: '192.168.1.11',
    type: 'Serveur',
    os: 'CentOS 8',
    status: 'online',
    location: 'Salle serveur A - Rack 02',
    description: 'Serveur de sauvegarde MySQL/PostgreSQL',
    lastSeen: new Date().toISOString(),
    uptime: '30 jours, 08:15:22',
    vendor: 'HP',
    model: 'ProLiant DL380 Gen10',
    serialNumber: 'SRV-DB-2024-001',
    firmware: '2.10.1',
    cpuModel: 'Intel Xeon Gold 6230 @ 2.1GHz',
    cpuCores: 20,
    totalRam: 128,
    totalDisk: 4000,
    interfaces: [{ ip: '192.168.1.11' }],
    groups: [{ name: 'Serveur' }],
  },
  {
    id: '3',
    hostid: '3',
    name: 'RTR-CORE',
    ip: '192.168.1.1',
    type: 'Routeur',
    os: 'Cisco IOS 15.2',
    status: 'online',
    location: 'Salle réseau - Baie principale',
    description: 'Routeur core',
    lastSeen: new Date().toISOString(),
    uptime: '120 jours, 03:45:12',
    vendor: 'Cisco',
    model: 'ISR 4451',
    serialNumber: 'RTR-CORE-2024-001',
    firmware: '16.9.6',
    cpuModel: 'Cavium Octeon III',
    cpuCores: 4,
    totalRam: 8,
    totalDisk: 16,
    interfaces: [{ ip: '192.168.1.1' }],
    groups: [{ name: 'Routeur' }],
  },
  {
    id: '4',
    hostid: '4',
    name: 'SW-FLOOR1',
    ip: '192.168.1.20',
    type: 'Switch',
    os: 'Cisco IOS 15.2',
    status: 'online',
    location: 'Étage 1 - Baie réseau',
    description: 'Switch distribution étage 1',
    lastSeen: new Date().toISOString(),
    uptime: '90 jours, 15:22:33',
    vendor: 'Cisco',
    model: 'Catalyst 9300',
    serialNumber: 'SW-FLOOR1-2024-001',
    firmware: '17.6.3',
    cpuModel: 'ARM Cortex-A57',
    cpuCores: 4,
    totalRam: 8,
    totalDisk: 16,
    interfaces: [{ ip: '192.168.1.20' }],
    groups: [{ name: 'Switch' }],
  },
  {
    id: '5',
    hostid: '5',
    name: 'SW-FLOOR2',
    ip: '192.168.1.21',
    type: 'Switch',
    os: 'Cisco IOS 15.2',
    status: 'offline',      // status "1" dans l'ancien = hors ligne
    location: 'Étage 2 - Baie réseau',
    description: 'Switch distribution étage 2',
    lastSeen: new Date(Date.now() - 3600000).toISOString(),
    uptime: '0',
    vendor: 'Cisco',
    model: 'Catalyst 2960',
    serialNumber: 'SW-FLOOR2-2024-001',
    firmware: '15.2.7',
    cpuModel: 'ARM Cortex-A9',
    cpuCores: 2,
    totalRam: 4,
    totalDisk: 8,
    interfaces: [{ ip: '192.168.1.21' }],
    groups: [{ name: 'Switch' }],
  },
  {
    id: '6',
    hostid: '6',
    name: 'PC-ADMIN',
    ip: '192.168.1.50',
    type: 'Poste',
    os: 'Windows 11 Pro',
    status: 'warning',
    location: 'Bureau administrateur',
    description: 'Poste de travail administrateur réseau',
    lastSeen: new Date().toISOString(),
    uptime: '15 jours, 22:10:45',
    vendor: 'Dell',
    model: 'OptiPlex 7090',
    serialNumber: 'PC-ADMIN-2024-001',
    firmware: '1.12.0',
    cpuModel: 'Intel Core i7-11700 @ 2.5GHz',
    cpuCores: 8,
    totalRam: 32,
    totalDisk: 1000,
    interfaces: [{ ip: '192.168.1.50' }],
    groups: [{ name: 'Poste' }],
  },
];

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function randomInRange(min, max, decimals = 0) {
  const value = Math.random() * (max - min) + min;
  return decimals > 0 ? parseFloat(value.toFixed(decimals)) : Math.round(value);
}

function generateVariation(base, variance = 5) {
  return Math.max(0, Math.min(100, base + randomInRange(-variance, variance, 1)));
}

function generateMacAddress() {
  const hex = '0123456789ABCDEF';
  let mac = '';
  for (let i = 0; i < 6; i++) {
    mac += hex[randomInRange(0, 15)] + hex[randomInRange(0, 15)];
    if (i < 5) mac += ':';
  }
  return mac;
}

function generateIPv6() {
  const hex = '0123456789abcdef';
  let ipv6 = 'fe80::';
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) ipv6 += hex[randomInRange(0, 15)];
    if (i < 3) ipv6 += ':';
  }
  return ipv6;
}

// ─────────────────────────────────────────────
// ANCIEN : generateMetrics (par hostid string)
// Utilisé par call("item.get") — NE PAS TOUCHER
// ─────────────────────────────────────────────
function generateMetrics(hostid) {
  const base = {
    '1': { cpu: 85, ram: 89, disk: 78, network: 143 },
    '2': { cpu: 34, ram: 67, disk: 93, network: 18  },
    '3': { cpu: 62, ram: 41, disk: 38, network: 58  },
    '4': { cpu: 21, ram: 18, disk: 22, network: 13  },
    '5': { cpu: 0,  ram: 0,  disk: 0,  network: 0   },
    '6': { cpu: 73, ram: 54, disk: 61, network: 29  },
  };

  const b = base[hostid] || { cpu: 0, ram: 0, disk: 0, network: 0 };

  const vary = (val) => {
    if (val === 0) return 0;
    const delta = (Math.random() - 0.5) * 10;
    return Math.min(100, Math.max(0, parseFloat((val + delta).toFixed(1))));
  };

  return {
    cpu:     vary(b.cpu),
    ram:     vary(b.ram),
    disk:    vary(b.disk),
    network: vary(b.network),
  };
}

// ─────────────────────────────────────────────
// ANCIEN : call() — interface principale Zabbix
// Toutes tes routes Express l'utilisent → intact
// ─────────────────────────────────────────────
async function call(method, params) {
  await new Promise(resolve => setTimeout(resolve, 100));

  switch (method) {

    case 'host.get':
      // On génère depuis devices[] pour avoir une seule source de vérité
      return devices.map(d => ({
        hostid: d.hostid,
        name:   d.name,
        interfaces: d.interfaces,
        groups:     d.groups,
        status: d.status === 'offline' ? '1' : '0',
      }));

    case 'item.get': {
      const hostid = params.hostids?.[0];
      const metrics = generateMetrics(hostid);
      return [
        { itemid: `${hostid}01`, name: 'CPU utilization',    lastvalue: metrics.cpu.toString(),     units: '%'    },
        { itemid: `${hostid}02`, name: 'Memory utilization', lastvalue: metrics.ram.toString(),     units: '%'    },
        { itemid: `${hostid}03`, name: 'Disk utilization',   lastvalue: metrics.disk.toString(),    units: '%'    },
        { itemid: `${hostid}04`, name: 'Network bandwidth',  lastvalue: metrics.network.toString(), units: 'Mbps' },
      ];
    }

    case 'trigger.get':
      return [
        { triggerid: '1001', description: 'CPU critique',         priority: 4, lastchange: Math.floor(Date.now()/1000) - 180,  hosts: [{ name: 'SRV-PRINCIPAL' }] },
        { triggerid: '1002', description: 'RAM critique',         priority: 4, lastchange: Math.floor(Date.now()/1000) - 300,  hosts: [{ name: 'SRV-PRINCIPAL' }] },
        { triggerid: '1003', description: 'Équipement hors ligne',priority: 3, lastchange: Math.floor(Date.now()/1000) - 1080, hosts: [{ name: 'SW-FLOOR2'     }] },
        { triggerid: '1004', description: 'CPU élevé',            priority: 2, lastchange: Math.floor(Date.now()/1000) - 2700, hosts: [{ name: 'PC-ADMIN'      }] },
        { triggerid: '1005', description: 'Disque critique',      priority: 3, lastchange: Math.floor(Date.now()/1000) - 3600, hosts: [{ name: 'SRV-BACKUP'    }] },
        { triggerid: '1006', description: 'Bande passante élevée',priority: 2, lastchange: Math.floor(Date.now()/1000) - 7200, hosts: [{ name: 'RTR-CORE'      }] },
      ];

    default:
      return null;
  }
}

async function login() {
  console.log('✅ Zabbix Simulator (fusionné) actif');
  return 'simulated_token';
}

// ─────────────────────────────────────────────
// NOUVEAU : métriques enrichies (DeviceDetail)
// ─────────────────────────────────────────────
function generateBaseMetrics(device) {
  const isServer = device.type === 'Serveur';

  // On récupère les valeurs de base de generateMetrics() pour cohérence
  const base = generateMetrics(device.hostid);

  let baseCpu  = base.cpu  || (isServer ? randomInRange(25, 65) : randomInRange(10, 40));
  let baseRam  = base.ram  || (isServer ? randomInRange(40, 80) : randomInRange(20, 50));
  let baseDisk = base.disk || (isServer ? randomInRange(30, 70) : randomInRange(10, 40));

  if (device.status === 'warning') {
    baseCpu = randomInRange(75, 95);
    baseRam = randomInRange(80, 95);
  }

  return {
    cpu:  generateVariation(baseCpu, 3),
    ram:  generateVariation(baseRam, 2),
    disk: generateVariation(baseDisk, 1),
    network: {
      bytesIn:    randomInRange(100000, 5000000),
      bytesOut:   randomInRange(50000, 3000000),
      packetsIn:  randomInRange(1000, 50000),
      packetsOut: randomInRange(500, 30000),
      errorsIn:   randomInRange(0, 10),
      errorsOut:  randomInRange(0, 5),
    },
    temperature: isServer ? randomInRange(35, 65) : randomInRange(25, 45),
    loadAvg: isServer ? [
      randomInRange(0.5, 4, 2),
      randomInRange(0.5, 3.5, 2),
      randomInRange(0.5, 3, 2),
    ] : null,
  };
}

function generateMetricsHistory(device, hours = 24, interval = 5) {
  const now = new Date();
  const dataPoints = (hours * 60) / interval;
  const history = [];

  let baseCpu     = randomInRange(30, 50);
  let baseRam     = randomInRange(45, 65);
  let baseDisk    = randomInRange(40, 60);
  let baseNetwork = randomInRange(500000, 2000000);

  for (let i = dataPoints; i >= 0; i--) {
    const timestamp = new Date(now.getTime() - i * interval * 60 * 1000);
    const hour = timestamp.getHours();
    const isBusinessHours = hour >= 8 && hour <= 18;
    const loadMultiplier = isBusinessHours ? 1.3 : 0.7;

    baseCpu     = Math.max(5,      Math.min(95, baseCpu     + randomInRange(-3, 3)));
    baseRam     = Math.max(20,     Math.min(95, baseRam     + randomInRange(-1, 1)));
    baseDisk    = Math.max(10,     Math.min(90, baseDisk    + randomInRange(-0.5, 0.5, 1)));
    baseNetwork = Math.max(100000, baseNetwork + randomInRange(-200000, 200000));

    history.push({
      timestamp:   timestamp.toISOString(),
      cpu:         Math.min(100, baseCpu * loadMultiplier),
      ram:         baseRam,
      disk:        baseDisk,
      networkIn:   Math.round(baseNetwork * loadMultiplier),
      networkOut:  Math.round(baseNetwork * 0.6 * loadMultiplier),
      temperature: randomInRange(35, 55),
    });
  }

  return history;
}

function generateNetworkInterfaces(device) {
  const interfaces = [];
  const isServer = device.type === 'Serveur';
  const isSwitch = device.type === 'Switch';

  interfaces.push({
    name: 'eth0',
    displayName: 'Interface principale',
    type: 'Ethernet',
    status: 'up',
    speed: isServer ? '10 Gbps' : '1 Gbps',
    duplex: 'Full',
    mtu: 1500,
    macAddress: generateMacAddress(),
    ipv4: device.ip,
    ipv6: generateIPv6(),
    gateway: '192.168.1.1',
    dns: ['8.8.8.8', '8.8.4.4'],
    vlan: 1,
    stats: {
      bytesIn:    randomInRange(10000000000, 50000000000),
      bytesOut:   randomInRange(5000000000, 30000000000),
      packetsIn:  randomInRange(100000000, 500000000),
      packetsOut: randomInRange(50000000, 300000000),
      errorsIn:   randomInRange(0, 100),
      errorsOut:  randomInRange(0, 50),
      dropsIn:    randomInRange(0, 20),
      dropsOut:   randomInRange(0, 10),
    },
  });

  if (isServer) {
    interfaces.push({
      name: 'eth1',
      displayName: 'Interface management',
      type: 'Ethernet',
      status: 'up',
      speed: '1 Gbps',
      duplex: 'Full',
      mtu: 1500,
      macAddress: generateMacAddress(),
      ipv4: `192.168.100.${randomInRange(10, 50)}`,
      ipv6: generateIPv6(),
      gateway: '192.168.100.1',
      dns: ['192.168.100.1'],
      vlan: 100,
      stats: {
        bytesIn: randomInRange(100000000, 500000000),
        bytesOut: randomInRange(50000000, 300000000),
        packetsIn: randomInRange(1000000, 5000000),
        packetsOut: randomInRange(500000, 3000000),
        errorsIn: 0, errorsOut: 0, dropsIn: 0, dropsOut: 0,
      },
    });
  }

  if (isSwitch) {
    for (let i = 1; i <= 4; i++) {
      interfaces.push({
        name: `GigabitEthernet0/${i}`,
        displayName: `Port ${i}`,
        type: 'Ethernet',
        status: randomInRange(0, 10) > 2 ? 'up' : 'down',
        speed: '1 Gbps',
        duplex: 'Full',
        mtu: 1500,
        macAddress: generateMacAddress(),
        ipv4: null, ipv6: null, gateway: null, dns: null,
        vlan: randomInRange(1, 100),
        stats: {
          bytesIn:    randomInRange(1000000000, 10000000000),
          bytesOut:   randomInRange(500000000, 8000000000),
          packetsIn:  randomInRange(10000000, 100000000),
          packetsOut: randomInRange(5000000, 80000000),
          errorsIn:   randomInRange(0, 50),
          errorsOut:  randomInRange(0, 30),
          dropsIn:    randomInRange(0, 10),
          dropsOut:   randomInRange(0, 5),
        },
      });
    }
  }

  return interfaces;
}

function generateActiveConnections(device) {
  const connections = [];
  const protocols = ['TCP', 'UDP'];
  const states = ['ESTABLISHED', 'TIME_WAIT', 'CLOSE_WAIT', 'LISTEN'];
  const services = [
    { port: 22, name: 'SSH' }, { port: 80, name: 'HTTP' },
    { port: 443, name: 'HTTPS' }, { port: 3306, name: 'MySQL' },
    { port: 5432, name: 'PostgreSQL' }, { port: 6379, name: 'Redis' },
    { port: 8080, name: 'HTTP-Alt' }, { port: 3000, name: 'Node.js' },
  ];

  const numConnections = randomInRange(10, 30);
  for (let i = 0; i < numConnections; i++) {
    const service = services[randomInRange(0, services.length - 1)];
    connections.push({
      id: i + 1,
      protocol: protocols[randomInRange(0, 1)],
      localAddress: device.ip,
      localPort: service.port,
      remoteAddress: `192.168.${randomInRange(1, 10)}.${randomInRange(1, 254)}`,
      remotePort: randomInRange(40000, 65000),
      state: states[randomInRange(0, states.length - 1)],
      service: service.name,
      pid: randomInRange(1000, 50000),
      duration: `${randomInRange(0, 23)}h ${randomInRange(0, 59)}m`,
      bytesTransferred: randomInRange(10000, 100000000),
    });
  }

  return connections;
}

function generateProcesses(device) {
  const processes = [];
  const isServer = device.type === 'Serveur';

  const systemProcesses = [
    { name: 'systemd',   user: 'root',             priority: 20 },
    { name: 'sshd',      user: 'root',             priority: 20 },
    { name: 'cron',      user: 'root',             priority: 20 },
    { name: 'rsyslogd',  user: 'syslog',           priority: 20 },
    { name: 'networkd',  user: 'systemd-network',  priority: 20 },
  ];

  const serverProcesses = [
    { name: 'nginx',        user: 'www-data', priority: 20 },
    { name: 'apache2',      user: 'www-data', priority: 20 },
    { name: 'mysqld',       user: 'mysql',    priority: 20 },
    { name: 'postgres',     user: 'postgres', priority: 20 },
    { name: 'node',         user: 'nodejs',   priority: 20 },
    { name: 'python3',      user: 'app',      priority: 20 },
    { name: 'java',         user: 'tomcat',   priority: 20 },
    { name: 'redis-server', user: 'redis',    priority: 20 },
    { name: 'docker',       user: 'root',     priority: 20 },
    { name: 'containerd',   user: 'root',     priority: 20 },
  ];

  const allProcesses = isServer ? [...systemProcesses, ...serverProcesses] : systemProcesses;

  allProcesses.forEach((proc) => {
    const cpuUsage = (proc.name === 'mysqld' || proc.name === 'nginx')
      ? randomInRange(5, 25, 1) : randomInRange(0, 5, 1);
    const memUsage = (proc.name === 'mysqld' || proc.name === 'java')
      ? randomInRange(10, 30, 1) : randomInRange(0.1, 5, 1);

    processes.push({
      pid:       randomInRange(1, 50000),
      name:      proc.name,
      user:      proc.user,
      cpu:       cpuUsage,
      memory:    memUsage,
      memoryMB:  Math.round(memUsage * device.totalRam * 10.24),
      status:    'running',
      priority:  proc.priority,
      nice:      0,
      threads:   randomInRange(1, 50),
      startTime: new Date(Date.now() - randomInRange(1000000, 100000000000)).toISOString(),
      command:   `/usr/bin/${proc.name}`,
      openFiles: randomInRange(10, 500),
    });
  });

  return processes.sort((a, b) => b.cpu - a.cpu);
}

function generateIncidentHistory(device) {
  const incidentTypes = [
    { type: 'CPU élevé',               severity: 'warning',  description: 'Utilisation CPU supérieure à 80%' },
    { type: 'Mémoire critique',        severity: 'critical', description: 'Utilisation mémoire supérieure à 95%' },
    { type: 'Disque plein',            severity: 'critical', description: 'Espace disque inférieur à 5%' },
    { type: 'Service redémarré',       severity: 'info',     description: 'Le service a été redémarré automatiquement' },
    { type: 'Connexion perdue',        severity: 'critical', description: "Perte de connexion avec l'équipement" },
    { type: 'Latence élevée',          severity: 'warning',  description: 'Temps de réponse supérieur à 500ms' },
    { type: 'Erreurs réseau',          severity: 'warning',  description: "Augmentation des erreurs sur l'interface" },
    { type: 'Authentification échouée',severity: 'warning',  description: 'Tentatives de connexion échouées détectées' },
    { type: 'Mise à jour disponible',  severity: 'info',     description: 'Une mise à jour de sécurité est disponible' },
    { type: 'Backup réussi',           severity: 'info',     description: 'Sauvegarde quotidienne terminée avec succès' },
  ];

  const numIncidents = randomInRange(15, 30);
  const now = new Date();
  const incidents = [];

  for (let i = 0; i < numIncidents; i++) {
    const incident = incidentTypes[randomInRange(0, incidentTypes.length - 1)];
    const timestamp = new Date(now.getTime() - randomInRange(0, 30 * 24 * 60 * 60 * 1000));
    const isResolved = randomInRange(0, 10) > 2;

    incidents.push({
      id:            `INC-${String(1000 + i).padStart(5, '0')}`,
      type:          incident.type,
      severity:      incident.severity,
      description:   incident.description,
      timestamp:     timestamp.toISOString(),
      resolvedAt:    isResolved ? new Date(timestamp.getTime() + randomInRange(60000, 3600000)).toISOString() : null,
      status:        isResolved ? 'resolved' : 'active',
      acknowledgedBy: isResolved ? 'admin' : null,
      actions:       isResolved ? ['Alerte acquittée', 'Problème corrigé'] : [],
      relatedMetric: incident.type.includes('CPU') ? 'cpu'
        : incident.type.includes('Mémoire') ? 'ram'
        : incident.type.includes('Disque') ? 'disk'
        : 'network',
    });
  }

  return incidents.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

function generateAvailabilityStats(device) {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const dailyStats = [];

  for (let d = new Date(thirtyDaysAgo); d <= now; d.setDate(d.getDate() + 1)) {
    const uptime = (device.status === 'offline' && d.toDateString() === now.toDateString())
      ? randomInRange(0, 50, 2)
      : randomInRange(95, 100, 2);

    dailyStats.push({
      date:      new Date(d).toISOString().split('T')[0],
      uptime:    uptime,
      downtime:  100 - uptime,
      incidents: uptime < 99 ? randomInRange(1, 3) : 0,
    });
  }

  const avgUptime = dailyStats.reduce((sum, d) => sum + d.uptime, 0) / dailyStats.length;

  return {
    current:    device.status === 'online' ? 100 : 0,
    last24h:    randomInRange(98, 100, 2),
    last7d:     randomInRange(97, 100, 2),
    last30d:    parseFloat(avgUptime.toFixed(2)),
    dailyStats: dailyStats,
    mtbf:       `${randomInRange(100, 500)} heures`,
    mttr:       `${randomInRange(5, 30)} minutes`,
  };
}

// ─────────────────────────────────────────────
// API PUBLIQUE — nouvelles fonctions DeviceDetail
// ─────────────────────────────────────────────
function getAllDevices() {
  return devices.map(device => ({
    ...device,
    metrics: generateBaseMetrics(device),
  }));
}

function getDeviceById(id) {
  const device = devices.find(d => d.id === id || d.hostid === id);
  if (!device) return null;
  return { ...device, metrics: generateBaseMetrics(device) };
}

function getDeviceMetrics(id) {
  const device = devices.find(d => d.id === id || d.hostid === id);
  if (!device) return null;
  return { deviceId: device.id, timestamp: new Date().toISOString(), ...generateBaseMetrics(device) };
}

function getDeviceDetails(id) {
  const device = devices.find(d => d.id === id || d.hostid === id);
  if (!device) return null;

  return {
    ...device,
    metrics:        generateBaseMetrics(device),
    metricsHistory: generateMetricsHistory(device, 24, 5),
    availability:   generateAvailabilityStats(device),
    interfaces:     generateNetworkInterfaces(device),
    connections:    generateActiveConnections(device),
    processes:      generateProcesses(device),
    incidents:      generateIncidentHistory(device),
  };
}

function getDeviceMetricsHistory(id, hours = 24) {
  const device = devices.find(d => d.id === id || d.hostid === id);
  if (!device) return null;
  return { deviceId: device.id, period: `${hours}h`, history: generateMetricsHistory(device, hours, 5) };
}

function getDeviceNetworkInterfaces(id) {
  const device = devices.find(d => d.id === id || d.hostid === id);
  if (!device) return null;
  return { deviceId: device.id, interfaces: generateNetworkInterfaces(device), connections: generateActiveConnections(device) };
}

function getDeviceProcesses(id) {
  const device = devices.find(d => d.id === id || d.hostid === id);
  if (!device) return null;
  return {
    deviceId: device.id,
    processes: generateProcesses(device),
    summary: {
      total:    randomInRange(80, 150),
      running:  randomInRange(60, 100),
      sleeping: randomInRange(20, 50),
      stopped:  randomInRange(0, 5),
      zombie:   randomInRange(0, 2),
    },
  };
}

function getDeviceIncidents(id) {
  const device = devices.find(d => d.id === id || d.hostid === id);
  if (!device) return null;

  const incidents = generateIncidentHistory(device);
  return {
    deviceId: device.id,
    incidents: incidents,
    summary: {
      total:    incidents.length,
      active:   incidents.filter(i => i.status === 'active').length,
      resolved: incidents.filter(i => i.status === 'resolved').length,
      critical: incidents.filter(i => i.severity === 'critical').length,
      warning:  incidents.filter(i => i.severity === 'warning').length,
      info:     incidents.filter(i => i.severity === 'info').length,
    },
  };
}

// ─────────────────────────────────────────────
// EXPORTS
// ─────────────────────────────────────────────
module.exports = {
  // ← Ancien (routes existantes)
  login,
  call,
  generateMetrics,

  // ← Nouveau (DeviceDetail)
  getAllDevices,
  getDeviceById,
  getDeviceMetrics,
  getDeviceDetails,
  getDeviceMetricsHistory,
  getDeviceNetworkInterfaces,
  getDeviceProcesses,
  getDeviceIncidents,
};