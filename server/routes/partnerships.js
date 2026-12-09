const express = require("express");
const router = express.Router();
const PartnershipProposal = require("../models/PartnershipProposal");
const { body } = require("express-validator");
const { validate, requireConsent } = require("../middleware/validate");
const { formLimiter } = require("../middleware/rateLimiter");
const asyncHandler = require("../utils/asyncHandler");
const { sendPartnershipNotification } = require("../services/mailer");

router.post(
  "/",
  formLimiter,
  [
    body("organizationName").trim().notEmpty().withMessage("Organization name is required").isLength({ max: 150 }),
    body("contactName").trim().notEmpty().withMessage("Contact name is required").isLength({ max: 100 }),
    body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
    body("phone").trim().notEmpty().withMessage("Phone is required").isLength({ max: 20 }),
    body("location").trim().notEmpty().withMessage("Location is required").isLength({ max: 200 }),
    body("partnershipTypes").isArray({ min: 1 }).withMessage("At least one partnership type is required"),
    body("offerDetails").trim().notEmpty().withMessage("Offer details are required").isLength({ max: 3000 }),
    body("duration").optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
    body("capacity").optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
    requireConsent,
  ],
  validate,
  asyncHandler(async (req, res) => {
    const {
      organizationName,
      contactName,
      email,
      phone,
      location,
      partnershipTypes,
      offerDetails,
      duration,
      capacity,
    } = req.body;

    const proposal = new PartnershipProposal({
      organizationName,
      contactName,
      email,
      phone,
      location,
      partnershipTypes,
      offerDetails,
      duration,
      capacity,
      consentAt: new Date(),
    });
    await proposal.save();

    res.status(201).json({ success: true, message: "Proposal submitted successfully" });

    void sendPartnershipNotification({
      organizationName,
      contactName,
      email,
      phone,
      location,
      partnershipTypes,
      offerDetails,
      duration,
      capacity,
      docId: proposal._id,
      model: PartnershipProposal,
    });
  })
);

module.exports = router;
