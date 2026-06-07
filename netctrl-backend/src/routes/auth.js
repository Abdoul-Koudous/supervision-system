

// routes/auth.js
const express = require("express");
const router  = express.Router();
const { login, logout, me, updateProfile, updatePassword, getPreferences, updatePreferences } = require("../controllers/authController");
const auth = require("../middleware/auth"); // ← auth, pas authMiddleware

router.post("/login",  login);
router.post("/logout", logout);
router.get("/me",      auth, me);
router.put("/profile", auth, updateProfile);  // ← nouveau
router.put("/password",auth, updatePassword); // ← nouveau
router.get("/preferences", auth, getPreferences);
router.put("/preferences", auth, updatePreferences);

module.exports = router;