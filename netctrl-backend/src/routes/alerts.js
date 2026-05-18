const express = require("express");
const router  = express.Router();
const auth    = require("../middleware/auth");
const {
  getAlerts, acknowledgeAlert, resolveAlert
} = require("../controllers/alertsController");

router.get("/",              auth, getAlerts);
router.put("/:id/acknowledge", auth, acknowledgeAlert);
router.put("/:id/resolve",     auth, resolveAlert);

module.exports = router;