const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { body } = require("express-validator");
const { validate, requireConsent, passwordRule } = require("../middleware/validate");
const {
  loginLimiter,
  forgotPasswordIpLimiter,
  forgotPasswordEmailLimiter,
  resetPasswordLimiter,
  changePasswordLimiter,
} = require("../middleware/rateLimiter");
const protectUser = require("../middleware/authMiddleware");
const asyncHandler = require("../utils/asyncHandler");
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

const USER_RESET_MINUTES = 30;
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// POST /api/auth/signup
router.post(
  "/signup",
  loginLimiter,
  [
    body("username").trim().notEmpty().withMessage("Username is required"),
    body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
    passwordRule("password"),
    body("phone").trim().notEmpty().withMessage("Phone is required"),
    requireConsent,
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { username, email, phone, password } = req.body;

    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({
        success: false,
        message: "User already exists with this email",
      });
    }

    user = new User({
      username,
      email,
      phone,
      password,
      consentAt: new Date(),
    });

    await user.save();

    const payload = {
      user: {
        id: user.id,
      },
      tokenVersion: user.tokenVersion ?? 0,
    };

    const token = jwt.sign(payload, env.jwtSecret, {
      expiresIn: env.userJwtExpires,
    });

    res.status(201).json({
      token,
      user: { id: user.id, username: user.username, email: user.email },
    });
  })
);

// POST /api/auth/login
router.post(
  "/login",
  loginLimiter,
  [
    body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return res.status(400).json({ success: false, message: "Invalid Credentials" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Invalid Credentials" });
    }

    const payload = {
      user: {
        id: user.id,
      },
      tokenVersion: user.tokenVersion ?? 0,
    };

    const token = jwt.sign(payload, env.jwtSecret, {
      expiresIn: env.userJwtExpires,
    });

    res.json({
      token,
      user: { id: user.id, username: user.username, email: user.email },
    });
  })
);

// GET /api/auth/me
router.get(
  "/me",
  protectUser,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id).select("username email phone");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    res.json({
      id: user._id,
      username: user.username,
      email: user.email,
      phone: user.phone,
    });
  })
);

// POST /api/auth/forgot-password
router.post(
  "/forgot-password",
  forgotPasswordIpLimiter,
  forgotPasswordEmailLimiter,
  [body("email").isEmail().withMessage("Valid email is required").normalizeEmail()],
  validate,
  asyncHandler(async (req, res) => {
    const { email } = req.body;
    const user = await User.findOne({ email }).select("username email");

    if (user) {
      const { token, tokenHash, expiresAt } = createResetToken(USER_RESET_MINUTES);
      await User.updateOne(
        { _id: user._id },
        { $set: { resetTokenHash: tokenHash, resetTokenExpires: expiresAt } }
      );

      const resetUrl = `${env.publicSiteUrl}/reset-password?token=${token}`;
      await sendPasswordResetEmail({
        to: user.email,
        name: user.username,
        resetUrl,
        minutes: USER_RESET_MINUTES,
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

// POST /api/auth/reset-password
router.post(
  "/reset-password",
  resetPasswordLimiter,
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

    const user = await User.findOneAndUpdate(
      { resetTokenHash: tokenHash, resetTokenExpires: { $gt: now } },
      { $set: { resetTokenHash: null, resetTokenExpires: null } },
      { returnDocument: "before" }
    ).select("+resetTokenHash +password");

    if (!user || !safeCompareHashes(user.resetTokenHash, tokenHash)) {
      return res.status(400).json({
        success: false,
        message: "This reset link is invalid or has expired.",
      });
    }

    user.password = password;
    user.resetTokenHash = null;
    user.resetTokenExpires = null;
    user.passwordChangedAt = now;
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();

    await sendPasswordChangedEmail({ to: user.email, name: user.username });

    res.json({
      success: true,
      message: "Password updated. Please log in.",
    });
  })
);

// POST /api/auth/change-password
router.post(
  "/change-password",
  protectUser,
  changePasswordLimiter,
  [
    body("currentPassword").isString().notEmpty().withMessage("Current password is required"),
    passwordRule("newPassword"),
    body("newPassword")
      .custom((val, { req }) => val !== req.body.currentPassword)
      .withMessage("New password must differ from current password"),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id).select("+password");
    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid or revoked token" });
    }

    const isMatch = await user.comparePassword(req.body.currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    user.password = req.body.newPassword;
    user.resetTokenHash = null;
    user.resetTokenExpires = null;
    user.passwordChangedAt = new Date();
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();

    await sendPasswordChangedEmail({ to: user.email, name: user.username });

    const payload = {
      user: {
        id: user.id,
      },
      tokenVersion: user.tokenVersion,
    };

    const token = jwt.sign(payload, env.jwtSecret, {
      expiresIn: env.userJwtExpires,
    });

    res.json({ success: true, token });
  })
);

module.exports = router;
