const zabbix = require("../config/zabbixSimulator");
const db     = require("../config/db");
const { spawn } = require("child_process");
const path      = require("path");

// Convertit la priorité Zabbix en niveau lisible
function getLevel(priority) {
  if (priority >= 4) return "critical";
  if (priority >= 2) return "warning";
  return "info";
}

// Convertit un timestamp en texte lisible
function getTimeAgo(timestamp) {
  const diff = Math.floor(Date.now() / 1000) - timestamp;
  if (diff < 60)   return "Il y a quelques secondes";
  if (diff < 3600) return `Il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `Il y a ${Math.floor(diff / 3600)} h`;
  return `Il y a ${Math.floor(diff / 86400)} jour(s)`;
}

exports.getAlerts = async (req, res) => {
  try {
    // 1. Récupérer les triggers depuis le simulateur Zabbix
    const triggers = await zabbix.call("trigger.get", {
      output:      ["triggerid", "description", "priority", "lastchange"],
      filter:      { value: 1 },
      selectHosts: ["name"],
      sortfield:   "lastchange",
      sortorder:   "DESC",
    });

    if (!triggers) return res.status(500).json({ error: "Zabbix indisponible" });

    // 2. Pour chaque trigger, vérifier le statut dans notre MySQL
    const alerts = await Promise.all(triggers.map(async (t) => {
      const [rows] = await db.query(
        "SELECT status FROM incidents WHERE zabbix_trigger_id = ?",
        [t.triggerid]
      );

      // Si pas encore en base → on l'insère avec statut "ongoing"
     if (rows.length === 0) {
  const deviceName = t.hosts?.[0]?.name || "—";
  const level      = getLevel(t.priority);
  const niveauNum  = level === "critical" ? 2 : 1;

  // INSERT IGNORE évite les doublons si deux requêtes arrivent simultanément
  // affectedRows === 1 uniquement si c'est réellement une nouvelle insertion
  const [result] = await db.query(
    `INSERT IGNORE INTO incidents
       (device_name, zabbix_trigger_id, type, niveau, message, status)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [deviceName, t.triggerid, t.description, level, t.description, "ongoing"]
  );

  // On n'envoie la notif QUE si on a vraiment inséré (pas un doublon ignoré)
  if (result.affectedRows === 1) {
    const notifierPath = path.join(__dirname, "../../notifier.py");
    const proc = spawn("python", [
      notifierPath,
      String(niveauNum),
      deviceName,
      t.description,
      `Priorité ${t.priority}`,
    ]);

    proc.stdout.on("data", d => console.log(`[notifier] ${d.toString().trim()}`));
    proc.stderr.on("data", d => console.error(`[notifier] ❌ ${d.toString().trim()}`));
  }
}

      const status = rows[0]?.status || "ongoing";

      return {
        id:      t.triggerid,
        title:   t.description,
        device:  t.hosts?.[0]?.name || "—",
        level:   getLevel(t.priority),
        time:    getTimeAgo(t.lastchange),
        status,
        detail:  t.description,
      };
    }));

    res.json(alerts);
  } catch (err) {
    console.error("getAlerts erreur :", err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.acknowledgeAlert = async (req, res) => {
  try {
    await db.query(
      "UPDATE incidents SET status = 'ack' WHERE zabbix_trigger_id = ?",
      [req.params.id]
    );
    res.json({ message: "Alerte reconnue" });
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.resolveAlert = async (req, res) => {
  try {
    await db.query(
      "UPDATE incidents SET status = 'resolved' WHERE zabbix_trigger_id = ?",
      [req.params.id]
    );
    res.json({ message: "Alerte résolue" });
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur" });
  }
};