const express = require("express");
const router = express.Router();
const Volunteer = require("../models/Volunteer");
const { body } = require("express-validator");
const { validate, requireConsent } = require("../middleware/validate");
const { formLimiter } = require("../middleware/rateLimiter");
const asyncHandler = require("../utils/asyncHandler");
const { sendVolunteerEmails } = require("../services/mailer");

// POST /api/volunteer
router.post(
  "/",
  formLimiter,
  [
    body("name").trim().notEmpty().withMessage("Name is required").isLength({ max: 100 }),
    body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
    body("message").optional().trim().isLength({ max: 1000 }),
    requireConsent,
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { name, email, message } = req.body;

    // Prevent duplicate submissions
    const existing = await Volunteer.findOne({ email, message: message || undefined });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "You have already submitted this request.",
      });
    }

    const volunteer = new Volunteer({ name, email, message, consentAt: new Date() });
    await volunteer.save();

    res.status(201).json({
      success: true,
      message: "Volunteer submitted successfully.",
    });

    void sendVolunteerEmails({ name, email, message, docId: volunteer._id, model: Volunteer });
  })
);

module.exports = router;