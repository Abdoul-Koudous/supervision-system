/**
 * routes/logs.js
 * Toutes les routes /api/logs — avec middleware auth
 */
const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth');
const {
  getLogs,
  getDeviceLogs,
  searchLogs,
  exportLogs,
} = require('../controllers/logsController');

// ── Logs globaux (tous les équipements) ──────
router.get('/',        auth, getLogs);
router.get('/search',  auth, searchLogs);
router.get('/export',  auth, exportLogs);

// ── Logs par équipement ──────────────────────
router.get('/:id',     auth, getDeviceLogs);

module.exports = router;