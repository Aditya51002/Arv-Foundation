const express = require("express");
const router = express.Router();
const Admin = require("../models/Admin");
const jwt = require("jsonwebtoken");
const { body } = require("express-validator");
const { validate } = require("../middleware/validate");
const { loginLimiter } = require("../middleware/rateLimiter");
const protectAdmin = require("../middleware/adminMiddleware");
const requireRole = require("../middleware/requireRole");
const asyncHandler = require("../utils/asyncHandler");
const { logAudit } = require("../utils/audit");
const env = require("../config/env");

// ADMIN LOGIN
router.post(
  "/login",
  loginLimiter,
  [
    body("email")
      .trim()
      .notEmpty()
      .withMessage("Email is required")
      .isEmail()
      .withMessage("Valid email is required")
      .normalizeEmail(),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const cleanEmail = email.trim().toLowerCase();

    const admin = await Admin.findOne({ email: cleanEmail }).select("+password");
    if (!admin) {
      return res.status(400).json({ success: false, message: "Invalid credentials" });
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Invalid credentials" });
    }

    const token = jwt.sign(
      {
        id: admin._id,
        role: "admin",
        tokenVersion: admin.tokenVersion ?? 0,
      },
      env.adminJwtSecret,
      { expiresIn: env.adminJwtExpires }
    );

    res.json({
      message: "Login successful",
      token,
      admin: {
        id: admin._id,
        username: admin.username,
        email: admin.email,
        role: admin.role || "editor",
      },
    });
  })
);

// GET /api/admin/me
router.get(
  "/me",
  protectAdmin,
  asyncHandler(async (req, res) => {
    const admin = await Admin.findById(req.adminId)
      .select("username email role")
      .lean();
    if (!admin) {
      return res.status(401).json({ success: false, message: "Admin not found" });
    }
    res.json({
      id: admin._id,
      username: admin.username,
      email: admin.email,
      role: admin.role || "editor",
    });
  })
);

// POST /api/admin/logout-all (owner only)
router.post(
  "/logout-all",
  protectAdmin,
  requireRole("owner"),
  asyncHandler(async (req, res) => {
    await Admin.updateMany({}, { $inc: { tokenVersion: 1 } });
    await logAudit({
      adminId: req.adminId,
      action: "admin.logout_all",
      targetType: "Admin",
    });
    res.json({ success: true, message: "All admin sessions have been revoked" });
  })
);

module.exports = router;
