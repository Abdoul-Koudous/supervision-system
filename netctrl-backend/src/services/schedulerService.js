const cron = require("node-cron");
const db   = require("../config/db");
const { generateReport } = require("../controllers/reportsController");

// Jours → valeur cron
const dayMap = {
  monday:    "1",
  tuesday:   "2",
  wednesday: "3",
  thursday:  "4",
  friday:    "5",
  saturday:  "6",
  sunday:    "0",
};

async function startScheduler() {
  console.log("⏰ Scheduler démarré");

  // Vérifier toutes les minutes si un rapport doit être envoyé
  cron.schedule("* * * * *", async () => {
    try {
      const [rows] = await db.query(
        "SELECT * FROM system_settings LIMIT 1"
      );
      if (!rows.length) return;

      const config = rows[0];

      // Si auto_send désactivé → rien faire
      if (!config.auto_send) return;

      const now      = new Date();
      const dayNum   = String(now.getDay());         // 0=dim, 1=lun...
      const timeNow  = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const dayMatch = dayMap[config.send_day] === dayNum;
      const timeMatch = config.send_time === timeNow;

      if (!dayMatch || !timeMatch) return;

      console.log(`⏰ Déclenchement automatique — ${config.send_day} à ${config.send_time}`);

      // Simuler req/res pour réutiliser generateReport
      const fakeReq = {};
      const fakeRes = {
        json:   (data) => console.log("✅ Rapport auto :", data.message),
        status: (code) => ({ json: (data) => console.error("❌ Erreur rapport auto :", data) }),
      };

      await generateReport(fakeReq, fakeRes);

    } catch (err) {
      console.error("Scheduler erreur :", err.message);
    }
  });
}

module.exports = { startScheduler };