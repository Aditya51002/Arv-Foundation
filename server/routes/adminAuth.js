const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const jwt = require("jsonwebtoken");
const { body } = require("express-validator");
const { validate, passwordRule } = require("../middleware/validate");
const {
  loginLimiter,
  adminForgotPasswordIpLimiter,
  adminForgotPasswordEmailLimiter,
  adminResetPasswordLimiter,
  adminChangePasswordLimiter,
} = require("../middleware/rateLimiter");
const protectAdmin = require("../middleware/adminMiddleware");
const requireRole = require("../middleware/requireRole");
const asyncHandler = require("../utils/asyncHandler");
const { logAudit } = require("../utils/audit");
const {
  createResetToken,
  hashToken,
  isValidTokenFormat,
  safeCompareHashes,
} = require("../utils/resetToken");
const {
  sendPasswordResetEmail,
  sendPasswordChangedEmail,
} = require("../services/mailer");
const env = require("../config/env");

const ADMIN_RESET_MINUTES = 15;
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

// POST /api/admin/forgot-password
router.post(
  "/forgot-password",
  adminForgotPasswordIpLimiter,
  adminForgotPasswordEmailLimiter,
  [
    body("email")
      .trim()
      .isEmail()
      .withMessage("Valid email is required")
      .normalizeEmail(),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const cleanEmail = String(req.body.email || "").trim().toLowerCase();
    const admin = await Admin.findOne({ email: cleanEmail }).select("username email");

    if (admin) {
      const { token, tokenHash, expiresAt } = createResetToken(ADMIN_RESET_MINUTES);
      await Admin.updateOne(
        { _id: admin._id },
        { $set: { resetTokenHash: tokenHash, resetTokenExpires: expiresAt } }
      );

      const resetUrl = `${env.publicSiteUrl}/reset-password?token=${token}&type=admin`;
      await sendPasswordResetEmail({
        to: admin.email,
        name: admin.username,
        resetUrl,
        minutes: ADMIN_RESET_MINUTES,
      });
    } else {
      await delay(300);
    }

    res.status(200).json({
      success: true,
      message: "If an account exists for that email, a reset link has been sent.",
    });
  })
);

// POST /api/admin/reset-password
router.post(
  "/reset-password",
  adminResetPasswordLimiter,
  [
    body("token").isString().withMessage("Reset token is required"),
    passwordRule("password"),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { token, password } = req.body;

    if (!isValidTokenFormat(token)) {
      return res.status(400).json({
        success: false,
        message: "This reset link is invalid or has expired.",
      });
    }

    const tokenHash = hashToken(token);
    const now = new Date();

    const admin = await Admin.findOneAndUpdate(
      { resetTokenHash: tokenHash, resetTokenExpires: { $gt: now } },
      { $set: { resetTokenHash: null, resetTokenExpires: null } },
      { returnDocument: "before" }
    ).select("+resetTokenHash +password");

    if (!admin || !safeCompareHashes(admin.resetTokenHash, tokenHash)) {
      return res.status(400).json({
        success: false,
        message: "This reset link is invalid or has expired.",
      });
    }

    admin.password = password;
    admin.resetTokenHash = null;
    admin.resetTokenExpires = null;
    admin.passwordChangedAt = now;
    admin.tokenVersion = (admin.tokenVersion ?? 0) + 1;
    await admin.save();

    await sendPasswordChangedEmail({ to: admin.email, name: admin.username });

    await logAudit({
      adminId: admin._id,
      action: "admin.password_reset",
      targetType: "Admin",
      targetId: admin._id,
      meta: { via: "reset_link" },
    });

    res.json({
      success: true,
      message: "Password updated. Please log in.",
    });
  })
);

// POST /api/admin/change-password
router.post(
  "/change-password",
  protectAdmin,
  adminChangePasswordLimiter,
  [
    body("currentPassword").isString().notEmpty().withMessage("Current password is required"),
    passwordRule("newPassword"),
    body("newPassword")
      .custom((val, { req }) => val !== req.body.currentPassword)
      .withMessage("New password must differ from current password"),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const admin = await Admin.findById(req.adminId).select("+password");
    if (!admin) {
      return res.status(401).json({ success: false, message: "Invalid or revoked token" });
    }

    const isMatch = await admin.comparePassword(req.body.currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    admin.password = req.body.newPassword;
    admin.resetTokenHash = null;
    admin.resetTokenExpires = null;
    admin.passwordChangedAt = new Date();
    admin.tokenVersion = (admin.tokenVersion ?? 0) + 1;
    await admin.save();

    await sendPasswordChangedEmail({ to: admin.email, name: admin.username });

    await logAudit({
      adminId: admin._id,
      action: "admin.password_changed",
      targetType: "Admin",
      targetId: admin._id,
      meta: { via: "self_service" },
    });

    const token = jwt.sign(
      {
        id: admin._id,
        role: "admin",
        tokenVersion: admin.tokenVersion,
      },
      env.adminJwtSecret,
      { expiresIn: env.adminJwtExpires }
    );

    res.json({ success: true, token });
  })
);

// GET /api/admin/admins (owner only)
router.get(
  "/admins",
  protectAdmin,
  requireRole("owner"),
  asyncHandler(async (_req, res) => {
    const items = await Admin.find()
      .select("_id username email role passwordChangedAt")
      .sort({ createdAt: 1 })
      .lean();
    res.json({ items });
  })
);

// POST /api/admin/admins/:id/send-reset (owner only)
router.post(
  "/admins/:id/send-reset",
  protectAdmin,
  requireRole("owner"),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ success: false, message: "Admin not found" });
    }

    if (String(id) === String(req.adminId)) {
      return res.status(400).json({
        success: false,
        message: "Cannot send a reset link to yourself; use change-password instead.",
      });
    }

    const targetAdmin = await Admin.findById(id).select("username email role");
    if (!targetAdmin) {
      return res.status(404).json({ success: false, message: "Admin not found" });
    }

    const { token, tokenHash, expiresAt } = createResetToken(ADMIN_RESET_MINUTES);
    await Admin.updateOne(
      { _id: targetAdmin._id },
      { $set: { resetTokenHash: tokenHash, resetTokenExpires: expiresAt } }
    );

    const resetUrl = `${env.publicSiteUrl}/reset-password?token=${token}&type=admin`;
    await sendPasswordResetEmail({
      to: targetAdmin.email,
      name: targetAdmin.username,
      resetUrl,
      minutes: ADMIN_RESET_MINUTES,
    });

    await logAudit({
      adminId: req.adminId,
      action: "admin.password_reset_requested",
      targetType: "Admin",
      targetId: targetAdmin._id,
      meta: { targetEmail: targetAdmin.email },
    });

    res.json({ success: true, message: "Password reset link sent." });
  })
);

module.exports = router;
