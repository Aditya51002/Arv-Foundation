const express = require("express");
const router = express.Router();
const { body } = require("express-validator");
const Subscriber = require("../models/Subscriber");
const rateLimit = require("express-rate-limit");
const { validate } = require("../middleware/validate");
const asyncHandler = require("../utils/asyncHandler");
const { verifyUnsubscribeToken } = require("../utils/unsubscribeToken");

// Simple rate limit to prevent subscription spamming
const subscribeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: 3,
  skip: () => process.env.NODE_ENV === "test",
  message: { success: false, message: "Too many subscription attempts, please try again later" },
});

// POST /api/newsletter/subscribe
router.post(
  "/subscribe",
  subscribeLimiter,
  [
    body("email")
      .trim()
      .notEmpty()
      .withMessage("Email is required")
      .isEmail()
      .withMessage("Valid email is required")
      .normalizeEmail(),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { email } = req.body;

    // Check if already subscribed
    const existing = await Subscriber.findOne({ email });
    if (existing) {
      if (!existing.active) {
        // Re-subscribe them implicitly
        existing.active = true;
        await existing.save();
        return res.status(200).json({
          success: true,
          message: "Successfully resubscribed to the newsletter!",
        });
      }
      return res.status(400).json({
        success: false,
        message: "Email is already subscribed",
      });
    }

    const newSubscriber = new Subscriber({ email });
    await newSubscriber.save();

    res.status(201).json({
      success: true,
      message: "Successfully subscribed to the newsletter!",
    });
  })
);

// GET /api/newsletter/unsubscribe?token=...
router.get(
  "/unsubscribe",
  asyncHandler(async (req, res) => {
    const email = verifyUnsubscribeToken(req.query.token);
    if (!email) {
      return res
        .status(400)
        .type("html")
        .send("<!doctype html><html><body><p>Invalid link</p></body></html>");
    }

    await Subscriber.findOneAndUpdate({ email }, { active: false });
    res
      .status(200)
      .type("html")
      .send("<!doctype html><html><body><p>You have been unsubscribed</p></body></html>");
  })
);

module.exports = router;
