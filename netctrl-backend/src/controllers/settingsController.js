const db = require("../config/db");

exports.getSettings = async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM system_settings LIMIT 1");
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.updateGeneral = async (req, res) => {
  const { platformName, companyName, language, timezone, refreshRate } = req.body;
  try {
    await db.query(`
      UPDATE system_settings SET
        platform_name=?, company_name=?,
        language=?, timezone=?, refresh_rate=?
    `, [platformName, companyName, language, timezone, refreshRate]);
    res.json({ message: "Général sauvegardé" });
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.updateThresholds = async (req, res) => {
  const { cpu, ram, disk, network } = req.body;
  try {
    await db.query(`
      UPDATE system_settings SET
        cpu_warning=?,     cpu_critical=?,     cpu_catastrophic=?,
        ram_warning=?,     ram_critical=?,     ram_catastrophic=?,
        disk_warning=?,    disk_critical=?,    disk_catastrophic=?,
        network_warning=?, network_critical=?, network_catastrophic=?
    `, [
      cpu.warning,     cpu.critical,     cpu.catastrophic,
      ram.warning,     ram.critical,     ram.catastrophic,
      disk.warning,    disk.critical,    disk.catastrophic,
      network.warning, network.critical, network.catastrophic,
    ]);
    res.json({ message: "Seuils sauvegardés" });
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.updateZabbix = async (req, res) => {
  const { url, user, password, interval } = req.body;
  try {
    await db.query(`
      UPDATE system_settings SET
        zabbix_url=?, zabbix_user=?,
        zabbix_password=?, zabbix_interval=?
    `, [url, user, password, interval]);
    res.json({ message: "Zabbix sauvegardé" });
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur" });
  }
};

exports.updateReports = async (req, res) => {
  const {
    emailFrom, emailTo, smtpPassword,
    telegramToken, telegramChatId,
    sendDay, sendTime, autoSend
  } = req.body;
  try {
    await db.query(`
      UPDATE system_settings SET
        email_expediteur=?, email_directeur=?,
        smtp_password=?,    telegram_token=?,
        telegram_chat_id=?, send_day=?,
        send_time=?,        auto_send=?
    `, [
      emailFrom, emailTo, smtpPassword,
      telegramToken, telegramChatId,
      sendDay, sendTime, autoSend ? 1 : 0
    ]);
    res.json({ message: "Email & Rapports sauvegardés" });
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur" });
  }
};