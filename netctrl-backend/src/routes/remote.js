const express = require("express");
const router = express.Router();
const remoteController = require("../controllers/remoteController");
const auth = require("../middleware/auth");

// On garde juste la session SSH — les devices viennent de /api/devices
router.get("/session/:hostname", auth, remoteController.getSession);

module.exports = router;