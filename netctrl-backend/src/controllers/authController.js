const bcrypt = require("bcryptjs");
const jwt    = require("jsonwebtoken");
const db     = require("../config/db");
require("dotenv").config();

exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password)
    return res.status(400).json({ error: "Email et mot de passe requis" });

  try {
    const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email]);

    if (rows.length === 0)
      return res.status(401).json({ error: "Email ou mot de passe incorrect" });

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password);

    if (!valid)
      return res.status(401).json({ error: "Email ou mot de passe incorrect" });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES }
    );

    res.json({
      token,
      user: {
        id:         user.id,
        name:       user.name,
        first_name: user.first_name,
        last_name:  user.last_name,
        email:      user.email,
        role:       user.role
      }
    });

  } catch (err) {
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.logout = (req, res) => {
  res.json({ message: "Déconnecté" });
};

exports.me = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, name, first_name, last_name, email, role FROM users WHERE id = ?",
      [req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Utilisateur introuvable" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.updateProfile = async (req, res) => {
  const { first_name, last_name, email } = req.body;

  if (!first_name || !email)
    return res.status(400).json({ error: "Prénom et email requis" });

  try {
    await db.query(
      "UPDATE users SET first_name = ?, last_name = ?, name = ?, email = ? WHERE id = ?",
      [first_name, last_name, `${first_name} ${last_name}`.trim(), email, req.user.id]
    );
    const [rows] = await db.query(
      "SELECT id, name, first_name, last_name, email, role FROM users WHERE id = ?",
      [req.user.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.updatePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword)
    return res.status(400).json({ error: "Champs requis manquants" });

  if (newPassword.length < 6)
    return res.status(400).json({ error: "Mot de passe trop court (6 min)" });

  try {
    const [rows] = await db.query("SELECT * FROM users WHERE id = ?", [req.user.id]);

    const valid = await bcrypt.compare(currentPassword, rows[0].password);
    if (!valid)
      return res.status(401).json({ error: "Mot de passe actuel incorrect" });

    const hashed = await bcrypt.hash(newPassword, 10);
    await db.query("UPDATE users SET password = ? WHERE id = ?", [hashed, req.user.id]);

    res.json({ message: "Mot de passe mis à jour" });
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.getPreferences = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM user_preferences WHERE user_id = ?",
      [req.user.id]
    );

    // Si pas encore de préférences → on crée avec les défauts
    if (rows.length === 0) {
      await db.query(
        "INSERT INTO user_preferences (user_id) VALUES (?)",
        [req.user.id]
      );
      return res.json({
        email_notif: 1, telegram_notif: 1, alert_sound: 0,
        auto_report: 1, critical_only: 0, browser_notif: 0, dark_mode: 1,
      });
    }

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.updatePreferences = async (req, res) => {
  const {
    email_notif, telegram_notif, alert_sound,
    auto_report, critical_only, browser_notif, dark_mode,
  } = req.body;

  try {
    await db.query(
      `UPDATE user_preferences SET
        email_notif    = ?, telegram_notif = ?, alert_sound  = ?,
        auto_report    = ?, critical_only  = ?, browser_notif = ?,
        dark_mode      = ?
       WHERE user_id = ?`,
      [
        email_notif, telegram_notif, alert_sound,
        auto_report, critical_only, browser_notif,
        dark_mode, req.user.id,
      ]
    );

    const [rows] = await db.query(
      "SELECT * FROM user_preferences WHERE user_id = ?",
      [req.user.id]
    );

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur" });
  }
};