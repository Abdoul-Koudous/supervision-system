/**
 * controllers/logsController.js
 * Gestion des logs des équipements via Zabbix
 */
const zabbix = require('../config/zabbixConnector');

// ─────────────────────────────────────────────
// NIVEAUX DE LOG
// ─────────────────────────────────────────────
const LOG_LEVELS = {
  0: { label: 'INFO',    cls: 'info'    },
  1: { label: 'WARNING', cls: 'warning' },
  2: { label: 'ERROR',   cls: 'error'   },
  3: { label: 'CRITICAL',cls: 'critical'},
};

// ─────────────────────────────────────────────
// FORMATER UN LOG ZABBIX
// ─────────────────────────────────────────────
function formatLog(log) {
  const severity = parseInt(log.severity || 0);
  const level    = LOG_LEVELS[severity] || LOG_LEVELS[0];
  return {
    id:        log.eventid   || log.itemid,
    deviceId:  log.hostid,
    deviceName:log.hosts?.[0]?.name || 'Inconnu',
    message:   log.name      || log.value || 'Événement réseau',
    level:     level.label,
    cls:       level.cls,
    timestamp: new Date(parseInt(log.clock) * 1000).toISOString(),
    source:    log.source    || 'system',
  };
}

// ─────────────────────────────────────────────
// GET /api/logs
// Tous les logs de tous les équipements
// ─────────────────────────────────────────────
exports.getLogs = async (req, res) => {
  try {
    const limit  = parseInt(req.query.limit)  || 100;
    const level  = req.query.level            || 'all';
    const hours  = parseInt(req.query.hours)  || 24;

    const since  = Math.floor(Date.now() / 1000) - hours * 3600;

    // Récupérer les événements Zabbix
    const events = await zabbix.call('event.get', {
      output:       'extend',
      selectHosts:  ['name', 'hostid'],
      time_from:    since,
      limit,
      sortfield:    'clock',
      sortorder:    'DESC',
    });

    if (!events) {
      return res.status(500).json({ success: false, error: 'Zabbix indisponible' });
    }

    let logs = events.map(formatLog);

    // Filtrer par niveau si demandé
    if (level !== 'all') {
      logs = logs.filter(l => l.level.toLowerCase() === level.toLowerCase());
    }

    // Statistiques
    const stats = {
      total:    logs.length,
      info:     logs.filter(l => l.level === 'INFO').length,
      warning:  logs.filter(l => l.level === 'WARNING').length,
      error:    logs.filter(l => l.level === 'ERROR').length,
      critical: logs.filter(l => l.level === 'CRITICAL').length,
    };

    res.json({
      success: true,
      data:    { logs, stats },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('getLogs erreur :', err.message);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
};

// ─────────────────────────────────────────────
// GET /api/logs/:id
// Logs d'un équipement spécifique
// ─────────────────────────────────────────────
exports.getDeviceLogs = async (req, res) => {
  try {
    const { id }  = req.params;
    const limit   = parseInt(req.query.limit) || 50;
    const hours   = parseInt(req.query.hours) || 24;
    const since   = Math.floor(Date.now() / 1000) - hours * 3600;

    const events = await zabbix.call('event.get', {
      output:      'extend',
      selectHosts: ['name', 'hostid'],
      hostids:     [id],
      time_from:   since,
      limit,
      sortfield:   'clock',
      sortorder:   'DESC',
    });

    if (!events) {
      return res.status(500).json({ success: false, error: 'Zabbix indisponible' });
    }

    const logs = events.map(formatLog);

    // Statistiques par équipement
    const stats = {
      total:    logs.length,
      info:     logs.filter(l => l.level === 'INFO').length,
      warning:  logs.filter(l => l.level === 'WARNING').length,
      error:    logs.filter(l => l.level === 'ERROR').length,
      critical: logs.filter(l => l.level === 'CRITICAL').length,
    };

    res.json({
      success: true,
      data:    { logs, stats },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('getDeviceLogs erreur :', err.message);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
};

// ─────────────────────────────────────────────
// GET /api/logs/search?q=apache&level=error
// Recherche full-text dans les logs
// ─────────────────────────────────────────────
exports.searchLogs = async (req, res) => {
  try {
    const query  = req.query.q     || '';
    const level  = req.query.level || 'all';
    const hours  = parseInt(req.query.hours) || 24;
    const since  = Math.floor(Date.now() / 1000) - hours * 3600;

    const events = await zabbix.call('event.get', {
      output:      'extend',
      selectHosts: ['name', 'hostid'],
      time_from:   since,
      limit:       500,
      sortfield:   'clock',
      sortorder:   'DESC',
      search:      query ? { name: query } : undefined,
    });

    if (!events) {
      return res.status(500).json({ success: false, error: 'Zabbix indisponible' });
    }

    let logs = events.map(formatLog);

    // Filtre niveau
    if (level !== 'all') {
      logs = logs.filter(l => l.level.toLowerCase() === level.toLowerCase());
    }

    // Filtre texte côté serveur si Zabbix search insuffisant
    if (query) {
      logs = logs.filter(l =>
        l.message.toLowerCase().includes(query.toLowerCase()) ||
        l.deviceName.toLowerCase().includes(query.toLowerCase()) ||
        l.source.toLowerCase().includes(query.toLowerCase())
      );
    }

    res.json({
      success: true,
      data:    { logs, total: logs.length, query },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('searchLogs erreur :', err.message);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
};

// ─────────────────────────────────────────────
// GET /api/logs/export?format=csv
// Export des logs en CSV
// ─────────────────────────────────────────────
exports.exportLogs = async (req, res) => {
  try {
    const hours = parseInt(req.query.hours) || 24;
    const since = Math.floor(Date.now() / 1000) - hours * 3600;

    const events = await zabbix.call('event.get', {
      output:      'extend',
      selectHosts: ['name', 'hostid'],
      time_from:   since,
      limit:       1000,
      sortfield:   'clock',
      sortorder:   'DESC',
    });

    if (!events) {
      return res.status(500).json({ success: false, error: 'Zabbix indisponible' });
    }

    const logs = events.map(formatLog);

    // Générer CSV
    const header = 'Date,Équipement,Niveau,Message,Source\n';
    const rows   = logs.map(l =>
      `"${new Date(l.timestamp).toLocaleString('fr-FR')}","${l.deviceName}","${l.level}","${l.message}","${l.source}"`
    ).join('\n');

    const csv = header + rows;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition',
      `attachment; filename="logs_${new Date().toISOString().split('T')[0]}.csv"`
    );
    res.send('\uFEFF' + csv); // BOM pour Excel
  } catch (err) {
    console.error('exportLogs erreur :', err.message);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
};
