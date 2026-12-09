const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const rateLimit = require("express-rate-limit");
const { body } = require("express-validator");
const { validate } = require("../middleware/validate");
const protectUser = require("../middleware/authMiddleware");
const asyncHandler = require("../utils/asyncHandler");
const env = require("../config/env");

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  skip: () => process.env.NODE_ENV === "test",
  message: {
    success: false,
    message: "Too many requests from this IP, please try again after 15 minutes",
  },
});

// POST /api/auth/signup
router.post(
  "/signup",
  authLimiter,
  [
    body("username").trim().notEmpty().withMessage("Username is required"),
    body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
    body("phone").trim().notEmpty().withMessage("Phone is required"),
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
    });

    await user.save();

    const payload = {
      user: {
        id: user.id,
      },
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
  authLimiter,
  [
    body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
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

module.exports = router;
