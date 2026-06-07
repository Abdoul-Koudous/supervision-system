const express = require("express");
const router  = express.Router();
const {
  getSettings,
  updateGeneral,
  updateThresholds,
  updateZabbix,
  updateReports,
} = require("../controllers/settingsController");
const auth = require("../middleware/auth");

router.get("/",           auth, getSettings);
router.put("/general",    auth, updateGeneral);
router.put("/thresholds", auth, updateThresholds);
router.put("/zabbix",     auth, updateZabbix);
router.put("/reports",    auth, updateReports);

module.exports = router;