const express = require("express");
const router  = express.Router();
const auth    = require("../middleware/auth");
const {
  getReports,
  generateReport
} = require("../controllers/reportsController");

router.get("/",          auth, getReports);
router.post("/generate", auth, generateReport);

module.exports = router;