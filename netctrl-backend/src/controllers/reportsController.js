const db = require("../config/db");
const nodemailer = require("nodemailer");
const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

function getWeekNumber(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

// ✅ Récupère la config SMTP depuis system_settings (comme notifier.py)
async function getSmtpConfig() {
  const [rows] = await db.query("SELECT * FROM system_settings LIMIT 1");
  if (!rows.length)
    throw new Error("Aucune configuration trouvée dans system_settings");
  return rows[0];
}

function genererPDF() {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(__dirname, "../../rapport_hebdo.py");

    // Windows → "python" | Linux/Mac → "python3"
    const proc = spawn("python", [scriptPath]);

    let output = "";
    proc.stdout.on("data", (d) => {
      const line = d.toString();
      output += line;
      console.log(`[rapport_hebdo] ${line.trim()}`);
    });
    proc.stderr.on("data", (d) =>
      console.error(`[rapport_hebdo] ❌ ${d.toString().trim()}`),
    );
    proc.on("close", (code) => {
      if (code !== 0)
        return reject(new Error(`Python a quitte avec le code ${code}`));
      const match = output.match(/PDF_PATH:(.+)/);
      if (!match)
        return reject(
          new Error("Chemin PDF introuvable dans la sortie Python"),
        );
      resolve(match[1].trim());
    });
  });
}

exports.getReports = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM reports ORDER BY created_at DESC",
    );
    res.json(rows);
  } catch (err) {
    console.error("getReports erreur :", err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.generateReport = async (req, res) => {
  try {
    const now = new Date();
    const weekNumber = getWeekNumber(now);
    const title = `Rapport hebdomadaire — ${now.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    })}`;

    // Bloquer si un rapport existe déjà pour cette semaine
    const [existing] = await db.query(
      "SELECT id FROM reports WHERE title = ?",
      [title],
    );
    if (existing.length > 0) {
      return res.status(409).json({
        error: `Un rapport existe déjà pour la semaine ${weekNumber}`,
      });
    }

    // Générer le PDF via Python
    let pdfPath;
    try {
      pdfPath = await genererPDF();
    } catch (pyErr) {
      console.error("Erreur génération PDF :", pyErr.message);
      return res.status(500).json({ error: "Erreur génération PDF" });
    }

    const stats = fs.statSync(pdfPath);
    const size = `${Math.round(stats.size / 1024)} Ko`;

    // Insérer en base
    const [result] = await db.query(
      `INSERT INTO reports (title, fichier_path, taille, envoye_par_email, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [title, pdfPath, size, false, now],
    );

    // ✅ Récupérer la config SMTP depuis system_settings (même logique que notifier.py)
    let config;
    try {
      config = await getSmtpConfig();
    } catch (cfgErr) {
      console.error("Config SMTP introuvable :", cfgErr.message);
      return res.json({
        message: "Rapport généré (config email manquante)",
        id: result.insertId,
      });
    }

    const expediteur = config.email_expediteur || "";
    const directeur = config.email_directeur || "";
    const password = config.smtp_password || "";

    if (!password) {
      console.warn("SMTP non configuré — email non envoyé");
      return res.json({
        message: "Rapport généré (email non configuré)",
        id: result.insertId,
      });
    }

    // Envoyer l'email avec le PDF en pièce jointe
    try {
      const transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: {
          user: expediteur,
          pass: password,
        },
      });

      await transporter.sendMail({
        from: `"Supervision Réseau" <${expediteur}>`,
        to: directeur,
        subject: title,
        html: `
          <html><body style="font-family:Arial;padding:20px">
            <h2 style="color:#2E75B6">Rapport Hebdomadaire de Supervision Réseau</h2>
            <p>Bonjour,</p>
            <p>Veuillez trouver ci-joint le rapport automatique
               pour la <b>semaine ${weekNumber}</b>.</p>
            <p style="color:#888;font-size:12px">
              Généré automatiquement — Plateforme de Supervision Réseau
            </p>
          </body></html>
        `,
        attachments: [
          {
            filename: path.basename(pdfPath),
            path: pdfPath,
          },
        ],
      });

      await db.query(
        "UPDATE reports SET envoye_par_email = true WHERE id = ?",
        [result.insertId],
      );

      res.json({
        message: "Rapport généré et envoyé par email",
        id: result.insertId,
      });
    } catch (emailErr) {
      console.error("Erreur email rapport :", emailErr.message);
      // Rapport créé mais email raté — pas bloquant
      res.json({
        message: "Rapport généré (email non envoyé)",
        id: result.insertId,
      });
    }
  } catch (err) {
    console.error("generateReport erreur :", err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.downloadReport = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT fichier_path, title FROM reports WHERE id = ?",
      [req.params.id],
    );

    if (!rows.length || !rows[0].fichier_path) {
      return res.status(404).json({ error: "Fichier introuvable" });
    }

    const filePath = rows[0].fichier_path;

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: "Fichier PDF supprimé du serveur" });
    }

    res.download(filePath, path.basename(filePath));
  } catch (err) {
    console.error("downloadReport erreur :", err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.deleteReport = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT fichier_path FROM reports WHERE id = ?",
      [req.params.id]
    );

    if (!rows.length) return res.status(404).json({ error: "Rapport introuvable" });

    // Supprimer le fichier PDF du disque
    const filePath = rows[0].fichier_path;
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Supprimer de la BDD
    await db.query("DELETE FROM reports WHERE id = ?", [req.params.id]);

    res.json({ message: "Rapport supprimé" });
  } catch (err) {
    console.error("deleteReport erreur :", err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
};