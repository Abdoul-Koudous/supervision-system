const express = require("express");
const router  = express.Router();
const auth    = require("../middleware/auth");
const {
  getDevices, getDevice, getDeviceMetrics
} = require("../controllers/devicesController");

router.get("/",           auth, getDevices);
router.get("/:id",        auth, getDevice);
router.get("/:id/metrics",auth, getDeviceMetrics);

module.exports = router;