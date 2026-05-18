const db         = require("../config/db");
const nodemailer = require("nodemailer");
require("dotenv").config();

function getWeekNumber(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

exports.getReports = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM reports ORDER BY created_at DESC"
    );
    res.json(rows);
  } catch (err) {
    console.error("getReports erreur :", err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.generateReport = async (req, res) => {
  try {
    const now   = new Date();
    const title = `Rapport hebdomadaire — Semaine ${getWeekNumber(now)}`;
    const size  = `${Math.floor(Math.random() * 80 + 180)} Ko`;

    const [result] = await db.query(
      "INSERT INTO reports (title, taille, envoye_par_email, created_at) VALUES (?, ?, ?, ?)",
      [title, size, false, now]
    );

    // Envoi email si configuré
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD,
        },
      });

      await transporter.sendMail({
        from:    process.env.SMTP_USER,
        to:      process.env.EMAIL_TO,
        subject: title,
        text:    `Bonjour,\n\nVeuillez trouver ci-joint le ${title}.\n\nNET-CTRL`,
      });

      await db.query(
        "UPDATE reports SET envoye_par_email = true WHERE id = ?",
        [result.insertId]
      );

      res.json({ message: "Rapport généré et envoyé par email", id: result.insertId });

    } catch (emailErr) {
      // Email échoue mais rapport est quand même créé
      res.json({ message: "Rapport généré (email non configuré)", id: result.insertId });
    }

  } catch (err) {
    console.error("generateReport erreur :", err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
};