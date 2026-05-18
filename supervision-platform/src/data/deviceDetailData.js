export const deviceDetailData = {
  1: {
    id: 1,
    name: "SRV-PRINCIPAL",
    ip: "192.168.1.10",
    type: "Serveur",
    os: "Ubuntu Server 22.04.3 LTS",
    uptime: "12 jours, 4h 22min",
    lastSeen: "Il y a 2 secondes",
    status: "online",

    // Aperçu
    cpu: {
      current: 87,
      average: 72,
      peak: 95,
      cores: 8,
      model: "Intel Xeon E5-2670 @ 2.60GHz",
      history: [
        { time: "14:00", value: 45 },
        { time: "14:05", value: 52 },
        { time: "14:10", value: 61 },
        { time: "14:15", value: 78 },
        { time: "14:20", value: 87 },
        { time: "14:25", value: 91 },
        { time: "14:30", value: 83 },
        { time: "14:35", value: 87 },
      ],
    },
    ram: {
      total: 16,
      used: 14.2,
      free: 1.8,
      cached: 2.1,
      history: [
        { time: "14:00", value: 70 },
        { time: "14:05", value: 74 },
        { time: "14:10", value: 78 },
        { time: "14:15", value: 82 },
        { time: "14:20", value: 88 },
        { time: "14:25", value: 91 },
        { time: "14:30", value: 89 },
        { time: "14:35", value: 91 },
      ],
    },
    disk: {
      total: 500,
      used: 390,
      free: 110,
      partitions: [
        { name: "/",       used: 390, total: 500 },
        { name: "/boot",   used: 0.4, total: 1   },
        { name: "/var",    used: 45,  total: 100  },
      ],
    },

    // Réseau
    network: {
      interfaces: ["eth0", "eth1"],
      activeInterface: "eth0",
      bandwidth: [
        { time: "14:00", in: 45,  out: 12 },
        { time: "14:05", in: 78,  out: 23 },
        { time: "14:10", in: 112, out: 34 },
        { time: "14:15", in: 89,  out: 28 },
        { time: "14:20", in: 134, out: 45 },
        { time: "14:25", in: 156, out: 67 },
        { time: "14:30", in: 98,  out: 32 },
        { time: "14:35", in: 143, out: 54 },
      ],
      packetLoss: [
        { time: "14:00", value: 0   },
        { time: "14:05", value: 0   },
        { time: "14:10", value: 0.2 },
        { time: "14:15", value: 0   },
        { time: "14:20", value: 1.4 },
        { time: "14:25", value: 0   },
        { time: "14:30", value: 0   },
        { time: "14:35", value: 0.5 },
      ],
      latency: [
        { time: "14:00", value: 2  },
        { time: "14:05", value: 3  },
        { time: "14:10", value: 2  },
        { time: "14:15", value: 8  },
        { time: "14:20", value: 4  },
        { time: "14:25", value: 2  },
        { time: "14:30", value: 3  },
        { time: "14:35", value: 2  },
      ],
    },

    // Processus
    processes: [
      { name: "chrome",     cpu: 72.3, ram: 8.1,  pid: 1234, status: "running" },
      { name: "node",       cpu: 12.1, ram: 4.2,  pid: 1235, status: "running" },
      { name: "mysql",      cpu: 8.4,  ram: 12.3, pid: 1236, status: "running" },
      { name: "nginx",      cpu: 2.1,  ram: 1.2,  pid: 1237, status: "running" },
      { name: "zabbix_agent",cpu: 0.8, ram: 0.5,  pid: 1238, status: "running" },
    ],
    services: [
      { name: "nginx",   status: "active"   },
      { name: "mysql",   status: "active"   },
      { name: "ssh",     status: "active"   },
      { name: "zabbix",  status: "active"   },
      { name: "cron",    status: "active"   },
      { name: "apache2", status: "inactive" },
    ],

    // Historique
    incidents: [
      { time: "Il y a 3 min",  title: "CPU critique",  level: "critical" },
      { time: "Il y a 5 min",  title: "RAM critique",  level: "critical" },
      { time: "Il y a 2 h",    title: "Service arrêté",level: "warning"  },
      { time: "Il y a 1 jour", title: "Pic CPU 95%",   level: "warning"  },
    ],
    loadHistory: [
      { day: "Lun", cpu: 45, ram: 68 },
      { day: "Mar", cpu: 62, ram: 72 },
      { day: "Mer", cpu: 58, ram: 70 },
      { day: "Jeu", cpu: 71, ram: 78 },
      { day: "Ven", cpu: 83, ram: 85 },
      { day: "Sam", cpu: 76, ram: 80 },
      { day: "Dim", cpu: 87, ram: 91 },
    ],
  },

  2: {
    id: 2,
    name: "SRV-BACKUP",
    ip: "192.168.1.11",
    type: "Serveur",
    os: "Ubuntu Server 22.04.3 LTS",
    uptime: "5 jours, 11h 03min",
    lastSeen: "Il y a 4 secondes",
    status: "online",
    cpu:  { current: 34, average: 28, peak: 61, cores: 4, model: "Intel Xeon E3-1220 @ 3.10GHz",
      history: [
        { time: "14:00", value: 20 }, { time: "14:05", value: 25 },
        { time: "14:10", value: 30 }, { time: "14:15", value: 28 },
        { time: "14:20", value: 34 }, { time: "14:25", value: 31 },
        { time: "14:30", value: 29 }, { time: "14:35", value: 34 },
      ]},
    ram:  { total: 8, used: 5.4, free: 2.6, cached: 1.2,
      history: [
        { time: "14:00", value: 60 }, { time: "14:05", value: 62 },
        { time: "14:10", value: 65 }, { time: "14:15", value: 64 },
        { time: "14:20", value: 67 }, { time: "14:25", value: 66 },
        { time: "14:30", value: 68 }, { time: "14:35", value: 67 },
      ]},
    disk: { total: 2000, used: 1860, free: 140,
      partitions: [
        { name: "/",       used: 1860, total: 2000 },
        { name: "/backup", used: 980,  total: 1000 },
      ]},
    network: {
      interfaces: ["eth0"],
      activeInterface: "eth0",
      bandwidth: [
        { time: "14:00", in: 12, out: 8  }, { time: "14:05", in: 18, out: 12 },
        { time: "14:10", in: 15, out: 9  }, { time: "14:15", in: 22, out: 14 },
        { time: "14:20", in: 19, out: 11 }, { time: "14:25", in: 25, out: 16 },
        { time: "14:30", in: 21, out: 13 }, { time: "14:35", in: 18, out: 10 },
      ],
      packetLoss: [
        { time: "14:00", value: 0 }, { time: "14:05", value: 0 },
        { time: "14:10", value: 0 }, { time: "14:15", value: 0 },
        { time: "14:20", value: 0 }, { time: "14:25", value: 0 },
        { time: "14:30", value: 0 }, { time: "14:35", value: 0 },
      ],
      latency: [
        { time: "14:00", value: 1 }, { time: "14:05", value: 2 },
        { time: "14:10", value: 1 }, { time: "14:15", value: 1 },
        { time: "14:20", value: 2 }, { time: "14:25", value: 1 },
        { time: "14:30", value: 1 }, { time: "14:35", value: 2 },
      ],
    },
    processes: [
      { name: "rsync",       cpu: 18.2, ram: 3.1, pid: 2234, status: "running" },
      { name: "mysql",       cpu: 8.4,  ram: 9.2, pid: 2235, status: "running" },
      { name: "zabbix_agent",cpu: 0.6,  ram: 0.4, pid: 2236, status: "running" },
    ],
    services: [
      { name: "ssh",    status: "active"   },
      { name: "mysql",  status: "active"   },
      { name: "zabbix", status: "active"   },
      { name: "rsync",  status: "active"   },
      { name: "nginx",  status: "inactive" },
    ],
    incidents: [
      { time: "Il y a 1 h",    title: "Disque critique 93%", level: "critical" },
      { time: "Il y a 1 jour", title: "Disque à 88%",        level: "warning"  },
    ],
    loadHistory: [
      { day: "Lun", cpu: 22, ram: 58 }, { day: "Mar", cpu: 28, ram: 61 },
      { day: "Mer", cpu: 25, ram: 60 }, { day: "Jeu", cpu: 30, ram: 63 },
      { day: "Ven", cpu: 32, ram: 65 }, { day: "Sam", cpu: 29, ram: 64 },
      { day: "Dim", cpu: 34, ram: 67 },
    ],
  },
  3: {
    id: 3,
    name: "RTR-CORE",
    ip: "192.168.1.1",
    type: "Routeur",
    os: "Cisco IOS 15.7",
    uptime: "5 jours, 14h 22min",
    lastSeen: "Il y a 3 secondes",
    status: "online",

    cpu: {
      current: 62, average: 48, peak: 78, cores: 2,
      model: "Cisco RISC @ 800MHz",
      history: [
        { time: "14:00", value: 35 }, { time: "14:05", value: 42 },
        { time: "14:10", value: 55 }, { time: "14:15", value: 61 },
        { time: "14:20", value: 58 }, { time: "14:25", value: 62 },
        { time: "14:30", value: 65 }, { time: "14:35", value: 62 },
      ],
    },
    ram: {
      total: 4, used: 1.6, free: 2.4, cached: 0.3,
      history: [
        { time: "14:00", value: 35 }, { time: "14:05", value: 37 },
        { time: "14:10", value: 38 }, { time: "14:15", value: 40 },
        { time: "14:20", value: 39 }, { time: "14:25", value: 41 },
        { time: "14:30", value: 40 }, { time: "14:35", value: 41 },
      ],
    },
    disk: {
      total: 8, used: 3, free: 5,
      partitions: [
        { name: "flash:", used: 3, total: 8 },
      ],
    },
    network: {
      interfaces: ["Gi0/0", "Gi0/1"],
      activeInterface: "Gi0/0",
      bandwidth: [
        { time: "14:00", in: 32, out: 18 }, { time: "14:05", in: 45, out: 22 },
        { time: "14:10", in: 38, out: 19 }, { time: "14:15", in: 52, out: 28 },
        { time: "14:20", in: 48, out: 25 }, { time: "14:25", in: 61, out: 32 },
        { time: "14:30", in: 44, out: 21 }, { time: "14:35", in: 58, out: 30 },
      ],
      packetLoss: [
        { time: "14:00", value: 0 }, { time: "14:05", value: 0 },
        { time: "14:10", value: 0 }, { time: "14:15", value: 0 },
        { time: "14:20", value: 0 }, { time: "14:25", value: 0 },
        { time: "14:30", value: 0 }, { time: "14:35", value: 0 },
      ],
      latency: [
        { time: "14:00", value: 1 }, { time: "14:05", value: 2 },
        { time: "14:10", value: 1 }, { time: "14:15", value: 1 },
        { time: "14:20", value: 2 }, { time: "14:25", value: 1 },
        { time: "14:30", value: 1 }, { time: "14:35", value: 1 },
      ],
    },
    processes: [
      { name: "routing",   cpu: 28.4, ram: 12.1, pid: 101, status: "running" },
      { name: "bgp",       cpu: 18.2, ram: 8.4,  pid: 102, status: "running" },
      { name: "snmp",      cpu: 4.1,  ram: 2.1,  pid: 103, status: "running" },
      { name: "netflow",   cpu: 8.3,  ram: 5.2,  pid: 104, status: "running" },
    ],
    services: [
      { name: "routing",  status: "active"   },
      { name: "bgp",      status: "active"   },
      { name: "snmp",     status: "active"   },
      { name: "netflow",  status: "active"   },
      { name: "ssh",      status: "active"   },
      { name: "telnet",   status: "inactive" },
    ],
    incidents: [
      { time: "Il y a 2 h",    title: "Bande passante élevée", level: "warning"  },
      { time: "Il y a 1 jour", title: "CPU pic 78%",           level: "warning"  },
    ],
    loadHistory: [
      { day: "Lun", cpu: 38, ram: 35 }, { day: "Mar", cpu: 44, ram: 37 },
      { day: "Mer", cpu: 41, ram: 36 }, { day: "Jeu", cpu: 52, ram: 39 },
      { day: "Ven", cpu: 58, ram: 40 }, { day: "Sam", cpu: 55, ram: 38 },
      { day: "Dim", cpu: 62, ram: 41 },
    ],
  },

  4: {
    id: 4,
    name: "SW-FLOOR1",
    ip: "192.168.1.20",
    type: "Switch",
    os: "Cisco IOS 12.2",
    uptime: "22 jours, 8h 11min",
    lastSeen: "Il y a 5 secondes",
    status: "online",

    cpu: {
      current: 21, average: 18, peak: 35, cores: 1,
      model: "Cisco RISC @ 400MHz",
      history: [
        { time: "14:00", value: 14 }, { time: "14:05", value: 16 },
        { time: "14:10", value: 19 }, { time: "14:15", value: 21 },
        { time: "14:20", value: 18 }, { time: "14:25", value: 20 },
        { time: "14:30", value: 22 }, { time: "14:35", value: 21 },
      ],
    },
    ram: {
      total: 2, used: 0.4, free: 1.6, cached: 0.1,
      history: [
        { time: "14:00", value: 18 }, { time: "14:05", value: 19 },
        { time: "14:10", value: 20 }, { time: "14:15", value: 20 },
        { time: "14:20", value: 19 }, { time: "14:25", value: 21 },
        { time: "14:30", value: 20 }, { time: "14:35", value: 20 },
      ],
    },
    disk: {
      total: 4, used: 0.9, free: 3.1,
      partitions: [
        { name: "flash:", used: 0.9, total: 4 },
      ],
    },
    network: {
      interfaces: ["Fa0/1", "Fa0/2", "Fa0/24"],
      activeInterface: "Fa0/1",
      bandwidth: [
        { time: "14:00", in: 8,  out: 4  }, { time: "14:05", in: 12, out: 6  },
        { time: "14:10", in: 10, out: 5  }, { time: "14:15", in: 14, out: 7  },
        { time: "14:20", in: 11, out: 5  }, { time: "14:25", in: 15, out: 8  },
        { time: "14:30", in: 12, out: 6  }, { time: "14:35", in: 13, out: 7  },
      ],
      packetLoss: [
        { time: "14:00", value: 0 }, { time: "14:05", value: 0 },
        { time: "14:10", value: 0 }, { time: "14:15", value: 0 },
        { time: "14:20", value: 0 }, { time: "14:25", value: 0 },
        { time: "14:30", value: 0 }, { time: "14:35", value: 0 },
      ],
      latency: [
        { time: "14:00", value: 1 }, { time: "14:05", value: 1 },
        { time: "14:10", value: 1 }, { time: "14:15", value: 2 },
        { time: "14:20", value: 1 }, { time: "14:25", value: 1 },
        { time: "14:30", value: 1 }, { time: "14:35", value: 1 },
      ],
    },
    processes: [
      { name: "switching", cpu: 12.1, ram: 8.2,  pid: 201, status: "running" },
      { name: "spanning",  cpu: 4.2,  ram: 3.1,  pid: 202, status: "running" },
      { name: "snmp",      cpu: 2.1,  ram: 1.4,  pid: 203, status: "running" },
    ],
    services: [
      { name: "switching",  status: "active"   },
      { name: "spanning",   status: "active"   },
      { name: "snmp",       status: "active"   },
      { name: "ssh",        status: "active"   },
      { name: "telnet",     status: "inactive" },
    ],
    incidents: [],
    loadHistory: [
      { day: "Lun", cpu: 14, ram: 18 }, { day: "Mar", cpu: 16, ram: 19 },
      { day: "Mer", cpu: 15, ram: 18 }, { day: "Jeu", cpu: 18, ram: 20 },
      { day: "Ven", cpu: 20, ram: 20 }, { day: "Sam", cpu: 19, ram: 19 },
      { day: "Dim", cpu: 21, ram: 20 },
    ],
  },

  5: {
    id: 5,
    name: "SW-FLOOR2",
    ip: "192.168.1.21",
    type: "Switch",
    os: "Cisco IOS 12.2",
    uptime: "0 jours, 0h 0min",
    lastSeen: "Il y a 18 min",
    status: "offline",

    cpu: {
      current: 0, average: 0, peak: 0, cores: 1,
      model: "Cisco RISC @ 400MHz",
      history: [
        { time: "14:00", value: 0 }, { time: "14:05", value: 0 },
        { time: "14:10", value: 0 }, { time: "14:15", value: 0 },
        { time: "14:20", value: 0 }, { time: "14:25", value: 0 },
        { time: "14:30", value: 0 }, { time: "14:35", value: 0 },
      ],
    },
    ram: {
      total: 2, used: 0, free: 0, cached: 0,
      history: [
        { time: "14:00", value: 0 }, { time: "14:05", value: 0 },
        { time: "14:10", value: 0 }, { time: "14:15", value: 0 },
        { time: "14:20", value: 0 }, { time: "14:25", value: 0 },
        { time: "14:30", value: 0 }, { time: "14:35", value: 0 },
      ],
    },
    disk: {
      total: 4, used: 0, free: 0,
      partitions: [
        { name: "flash:", used: 0, total: 4 },
      ],
    },
    network: {
      interfaces: ["Fa0/1"],
      activeInterface: "Fa0/1",
      bandwidth: [
        { time: "14:00", in: 0 , out: 0 }, { time: "14:05", in: 0, out: 0 },
        { time: "14:10", in: 0,  out: 0 }, { time: "14:15", in: 0, out: 0 },
        { time: "14:20", in: 0,  out: 0 }, { time: "14:25", in: 0, out: 0 },
        { time: "14:30", in: 0,  out: 0 }, { time: "14:35", in: 0, out: 0 },
      ],
      packetLoss: Array(8).fill({ value: 0 }).map((_, i) => ({
        time: `14:${String(i * 5).padStart(2, "0")}`, value: 0
      })),
      latency: Array(8).fill({ value: 0 }).map((_, i) => ({
        time: `14:${String(i * 5).padStart(2, "0")}`, value: 0
      })),
    },
    processes: [],
    services: [
      { name: "switching", status: "inactive" },
      { name: "spanning",  status: "inactive" },
      { name: "snmp",      status: "inactive" },
      { name: "ssh",       status: "inactive" },
    ],
    incidents: [
      { time: "Il y a 18 min", title: "Équipement hors ligne", level: "critical" },
      { time: "Il y a 2 h",    title: "Perte de connexion",    level: "critical" },
    ],
    loadHistory: [
      { day: "Lun", cpu: 18, ram: 20 }, { day: "Mar", cpu: 20, ram: 21 },
      { day: "Mer", cpu: 19, ram: 20 }, { day: "Jeu", cpu: 21, ram: 22 },
      { day: "Ven", cpu: 20, ram: 21 }, { day: "Sam", cpu: 0,  ram: 0  },
      { day: "Dim", cpu: 0,  ram: 0  },
    ],
  },

  6: {
    id: 6,
    name: "PC-ADMIN",
    ip: "192.168.1.50",
    type: "Poste",
    os: "Windows 11 Pro 22H2",
    uptime: "3 jours, 9h 45min",
    lastSeen: "Il y a 8 secondes",
    status: "online",

    cpu: {
      current: 73, average: 58, peak: 89, cores: 8,
      model: "Intel Core i7-12700 @ 2.10GHz",
      history: [
        { time: "14:00", value: 45 }, { time: "14:05", value: 52 },
        { time: "14:10", value: 61 }, { time: "14:15", value: 68 },
        { time: "14:20", value: 72 }, { time: "14:25", value: 78 },
        { time: "14:30", value: 70 }, { time: "14:35", value: 73 },
      ],
    },
    ram: {
      total: 16, used: 8.6, free: 7.4, cached: 3.2,
      history: [
        { time: "14:00", value: 48 }, { time: "14:05", value: 50 },
        { time: "14:10", value: 52 }, { time: "14:15", value: 53 },
        { time: "14:20", value: 54 }, { time: "14:25", value: 55 },
        { time: "14:30", value: 53 }, { time: "14:35", value: 54 },
      ],
    },
    disk: {
      total: 512, used: 312, free: 200,
      partitions: [
        { name: "C:\\",  used: 280, total: 420 },
        { name: "D:\\",  used: 32,  total: 92  },
      ],
    },
    network: {
      interfaces: ["Ethernet", "Wi-Fi"],
      activeInterface: "Ethernet",
      bandwidth: [
        { time: "14:00", in: 18, out: 8  }, { time: "14:05", in: 24, out: 12 },
        { time: "14:10", in: 21, out: 10 }, { time: "14:15", in: 28, out: 14 },
        { time: "14:20", in: 25, out: 11 }, { time: "14:25", in: 32, out: 16 },
        { time: "14:30", in: 22, out: 10 }, { time: "14:35", in: 29, out: 13 },
      ],
      packetLoss: [
        { time: "14:00", value: 0   }, { time: "14:05", value: 0   },
        { time: "14:10", value: 0   }, { time: "14:15", value: 0.1 },
        { time: "14:20", value: 0   }, { time: "14:25", value: 0   },
        { time: "14:30", value: 0   }, { time: "14:35", value: 0   },
      ],
      latency: [
        { time: "14:00", value: 3 }, { time: "14:05", value: 4 },
        { time: "14:10", value: 3 }, { time: "14:15", value: 5 },
        { time: "14:20", value: 3 }, { time: "14:25", value: 4 },
        { time: "14:30", value: 3 }, { time: "14:35", value: 3 },
      ],
    },
    processes: [
      { name: "Teams",    cpu: 32.4, ram: 12.1, pid: 3234, status: "running" },
      { name: "chrome",   cpu: 22.1, ram: 9.4,  pid: 3235, status: "running" },
      { name: "vscode",   cpu: 12.3, ram: 8.2,  pid: 3236, status: "running" },
      { name: "explorer", cpu: 2.1,  ram: 2.4,  pid: 3237, status: "running" },
      { name: "antivirus",cpu: 1.8,  ram: 1.9,  pid: 3238, status: "running" },
    ],
    services: [
      { name: "Windows Update",  status: "active"   },
      { name: "Antivirus",       status: "active"   },
      { name: "RDP",             status: "active"   },
      { name: "Zabbix Agent",    status: "active"   },
      { name: "Print Spooler",   status: "inactive" },
    ],
    incidents: [
      { time: "Il y a 45 min", title: "CPU élevé 89%",  level: "warning"  },
      { time: "Il y a 3 h",    title: "RAM à 78%",      level: "warning"  },
    ],
    loadHistory: [
      { day: "Lun", cpu: 42, ram: 48 }, { day: "Mar", cpu: 55, ram: 50 },
      { day: "Mer", cpu: 48, ram: 49 }, { day: "Jeu", cpu: 62, ram: 52 },
      { day: "Ven", cpu: 68, ram: 53 }, { day: "Sam", cpu: 71, ram: 54 },
      { day: "Dim", cpu: 73, ram: 54 },
    ],
  },
};