const express = require("express");
const router = express.Router();
const Contribution = require("../models/Contribution");
const { body } = require("express-validator");
const { validate, requireConsent } = require("../middleware/validate");
const { formLimiter } = require("../middleware/rateLimiter");
const asyncHandler = require("../utils/asyncHandler");
const { sendContributionEmails } = require("../services/mailer");

// POST: /api/contributions
router.post(
  "/",
  formLimiter,
  [
    body("name").trim().notEmpty().withMessage("Name is required").isLength({ max: 100 }),
    body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
    body("phone").trim().notEmpty().withMessage("Phone is required").isLength({ max: 20 }),
    body("message").trim().notEmpty().withMessage("Message is required").isLength({ max: 2000 }),
    body("types").isArray({ min: 1 }).withMessage("At least one contribution type is required"),
    requireConsent,
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { name, email, phone, message, types } = req.body;

    const newEntry = new Contribution({
      name,
      email,
      phone,
      message,
      types,
      consentAt: new Date(),
    });
    await newEntry.save();

    res.status(201).json({
      success: true,
      message: "Contribution recorded successfully.",
    });

    void sendContributionEmails({
      name,
      email,
      phone,
      message,
      types,
      docId: newEntry._id,
      model: Contribution,
    });
  })
);

module.exports = router;