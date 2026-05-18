async function call(method, params) {
  await new Promise(resolve => setTimeout(resolve, 100));

  switch (method) {

    case "host.get":
      return [
        { hostid: "1", name: "SRV-PRINCIPAL", interfaces: [{ ip: "192.168.1.10" }], groups: [{ name: "Serveur" }],  status: "0" },
        { hostid: "2", name: "SRV-BACKUP",    interfaces: [{ ip: "192.168.1.11" }], groups: [{ name: "Serveur" }],  status: "0" },
        { hostid: "3", name: "RTR-CORE",      interfaces: [{ ip: "192.168.1.1"  }], groups: [{ name: "Routeur" }],  status: "0" },
        { hostid: "4", name: "SW-FLOOR1",     interfaces: [{ ip: "192.168.1.20" }], groups: [{ name: "Switch"  }],  status: "0" },
        { hostid: "5", name: "SW-FLOOR2",     interfaces: [{ ip: "192.168.1.21" }], groups: [{ name: "Switch"  }],  status: "1" },
        { hostid: "6", name: "PC-ADMIN",      interfaces: [{ ip: "192.168.1.50" }], groups: [{ name: "Poste"   }],  status: "0" },
      ];

    case "item.get":
      const hostid = params.hostids?.[0];
      const metrics = generateMetrics(hostid);
      return [
        { itemid: `${hostid}01`, name: "CPU utilization",    lastvalue: metrics.cpu.toString(),     units: "%" },
        { itemid: `${hostid}02`, name: "Memory utilization", lastvalue: metrics.ram.toString(),     units: "%" },
        { itemid: `${hostid}03`, name: "Disk utilization",   lastvalue: metrics.disk.toString(),    units: "%" },
        { itemid: `${hostid}04`, name: "Network bandwidth",  lastvalue: metrics.network.toString(), units: "Mbps" },
      ];

    case "trigger.get":
      return [
        { triggerid: "1001", description: "CPU critique",         priority: 4, lastchange: Math.floor(Date.now()/1000) - 180,  hosts: [{ name: "SRV-PRINCIPAL" }] },
        { triggerid: "1002", description: "RAM critique",          priority: 4, lastchange: Math.floor(Date.now()/1000) - 300,  hosts: [{ name: "SRV-PRINCIPAL" }] },
        { triggerid: "1003", description: "Équipement hors ligne", priority: 3, lastchange: Math.floor(Date.now()/1000) - 1080, hosts: [{ name: "SW-FLOOR2"     }] },
        { triggerid: "1004", description: "CPU élevé",             priority: 2, lastchange: Math.floor(Date.now()/1000) - 2700, hosts: [{ name: "PC-ADMIN"      }] },
        { triggerid: "1005", description: "Disque critique",       priority: 3, lastchange: Math.floor(Date.now()/1000) - 3600, hosts: [{ name: "SRV-BACKUP"    }] },
        { triggerid: "1006", description: "Bande passante élevée", priority: 2, lastchange: Math.floor(Date.now()/1000) - 7200, hosts: [{ name: "RTR-CORE"      }] },
      ];

    default:
      return null;
  }
}

function generateMetrics(hostid) {
  const base = {
    "1": { cpu: 85, ram: 89, disk: 78, network: 143 },
    "2": { cpu: 34, ram: 67, disk: 93, network: 18  },
    "3": { cpu: 62, ram: 41, disk: 38, network: 58  },
    "4": { cpu: 21, ram: 18, disk: 22, network: 13  },
    "5": { cpu: 0,  ram: 0,  disk: 0,  network: 0   },
    "6": { cpu: 73, ram: 54, disk: 61, network: 29  },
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

async function login() {
  console.log("✅ Zabbix Simulator actif");
  return "simulated_token";
}

module.exports = { login, call, generateMetrics };