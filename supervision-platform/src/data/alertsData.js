export const alertsData = [
  { id: 1, title: "CPU critique",          device: "SRV-PRINCIPAL", type: "Serveur", time: "Il y a 3 min",  level: "critical", status: "ongoing",  icon: "cpu",      detail: "CPU 87%"  },
  { id: 2, title: "RAM critique",           device: "SRV-PRINCIPAL", type: "Serveur", time: "Il y a 5 min",  level: "critical", status: "ongoing",  icon: "server",   detail: "RAM 91%"  },
  { id: 3, title: "Équipement hors ligne",  device: "SW-FLOOR2",     type: "Switch",  time: "Il y a 18 min", level: "warning",  status: "ack",      icon: "wifi-off", detail: null       },
  { id: 4, title: "CPU élevé",              device: "PC-ADMIN",      type: "Poste",   time: "Il y a 45 min", level: "warning",  status: "ack",      icon: "cpu",      detail: "CPU 73%"  },
  { id: 5, title: "Disque critique",        device: "SRV-BACKUP",    type: "Serveur", time: "Il y a 1 h",    level: "warning",  status: "resolved", icon: "database", detail: "DISK 93%" },
  { id: 6, title: "Bande passante élevée",  device: "RTR-CORE",      type: "Routeur", time: "Il y a 2 h",    level: "info",     status: "resolved", icon: "activity", detail: null       },
  { id: 7, title: "RAM élevée",             device: "PC-ADMIN",      type: "Poste",   time: "Il y a 3 h",    level: "warning",  status: "resolved", icon: "server",   detail: "RAM 54%"  },
  { id: 8, title: "Service arrêté",         device: "SRV-PRINCIPAL", type: "Serveur", time: "Il y a 5 h",    level: "critical", status: "resolved", icon: "cpu",      detail: null       },
];