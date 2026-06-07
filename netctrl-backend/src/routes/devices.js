/**
 * routes/devices.js
 * Toutes les routes /api/devices — avec middleware auth
 */

const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth');
const {
  // Anciens
  getDevices,
  getDevice,
  getDeviceMetrics,
  // Nouveaux
  getDeviceDetails,
  getDeviceMetricsHistory,
  getDeviceNetwork,
  getDeviceProcesses,
  getDeviceIncidents,
  executeDeviceAction,
  getNetworkDeviceDetails,
} = require('../controllers/devicesController');

// ── Anciens (inchangés) ──────────────────────
router.get('/',            auth, getDevices);
router.get('/:id',         auth, getDevice);
router.get('/:id/metrics', auth, getDeviceMetrics);

// ── Nouveaux (DeviceDetail) ──────────────────
router.get( '/:id/details',         auth, getDeviceDetails);
router.get( '/:id/metrics/history', auth, getDeviceMetricsHistory);
router.get( '/:id/network',         auth, getDeviceNetwork);
router.get( '/:id/processes',       auth, getDeviceProcesses);
router.get( '/:id/incidents',       auth, getDeviceIncidents);
router.post('/:id/action/:action', auth, executeDeviceAction);
router.get('/:id/network-device', auth, getNetworkDeviceDetails);

module.exports = router;