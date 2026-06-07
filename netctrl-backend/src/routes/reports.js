const express = require("express");
const router  = express.Router();
const auth    = require("../middleware/auth");
const {
  getReports,
  generateReport,
  downloadReport,
  deleteReport
} = require("../controllers/reportsController");

router.get("/",             auth, getReports);
router.post("/generate",    auth, generateReport);

// ✅ CORRECTION : était "/reports/:id/download" → doublon avec le préfixe de montage
router.get("/:id/download", auth, downloadReport);
router.delete("/:id", auth, deleteReport);

module.exports = router;