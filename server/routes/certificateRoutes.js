const express = require("express");
const router = express.Router();
const { body, validationResult } = require("express-validator");
const CertificateRequest = require("../models/CertificateRequest");
const protectUser = require("../middleware/authMiddleware");
const { requireConsent } = require("../middleware/validate");
const { formLimiter, publicGetLimiter } = require("../middleware/rateLimiter");
const asyncHandler = require("../utils/asyncHandler");
const { CERTIFICATE_TYPE_KEYS, ROLES } = require("../constants/certificates");

// ── Validation chain for certificate request ───────────────────────────────
const certificateRequestValidators = [
  body("userName")
    .trim()
    .notEmpty().withMessage("Full name is required")
    .isLength({ max: 120 }).withMessage("Full name must be 120 characters or fewer"),

  body("email")
    .trim()
    .notEmpty().withMessage("Email address is required")
    .isEmail().withMessage("A valid email address is required")
    .normalizeEmail(),

  body("certificateType")
    .trim()
    .notEmpty().withMessage("Certificate type is required")
    .isIn(CERTIFICATE_TYPE_KEYS)
    .withMessage(`Certificate type must be one of: ${CERTIFICATE_TYPE_KEYS.join(", ")}`),

  body("role")
    .trim()
    .notEmpty().withMessage("Role is required")
    .isIn(ROLES)
    .withMessage(`Role must be one of: ${ROLES.join(", ")}`),

  body("programName")
    .trim()
    .notEmpty().withMessage("Program / project name is required")
    .isLength({ max: 200 }).withMessage("Program name must be 200 characters or fewer"),

  body("durationStart")
    .notEmpty().withMessage("Duration start date is required")
    .isISO8601().withMessage("Duration start must be a valid date"),

  body("durationEnd")
    .notEmpty().withMessage("Duration end date is required")
    .isISO8601().withMessage("Duration end must be a valid date")
    .custom((endVal, { req }) => {
      if (!req.body.durationStart) return true; // already caught above
      if (new Date(endVal) < new Date(req.body.durationStart)) {
        throw new Error("Duration end date must be on or after start date");
      }
      return true;
    }),

  body("description")
    .trim()
    .notEmpty().withMessage("Description of work is required")
    .isLength({ max: 1000 }).withMessage("Description must be 1000 characters or fewer"),

  requireConsent,
];

// ── POST /api/certificates/request ────────────────────────────────────────
router.post(
  "/request",
  formLimiter,
  protectUser,
  certificateRequestValidators,
  asyncHandler(async (req, res) => {
    // Return clean 400 with first validation error — never let a ValidationError
    // bubble into a raw 500.
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
        errors: errors.array(),
      });
    }

    const {
      userName,
      email,
      certificateType,
      role,
      programName,
      durationStart,
      durationEnd,
      description,
    } = req.body;

    const newRequest = new CertificateRequest({
      user: req.user.id,
      userName,
      email,
      certificateType,
      role,
      programName,
      durationStart: new Date(durationStart),
      durationEnd: new Date(durationEnd),
      description,
      consentAt: new Date(),
      // status defaults to "pending"
    });

    await newRequest.save();

    res.status(201).json({
      message: "Certificate request submitted successfully",
      data: newRequest,
    });
  })
);

// ── GET /api/certificates/my-requests ─────────────────────────────────────
router.get(
  "/my-requests",
  protectUser,
  asyncHandler(async (req, res) => {
    const requests = await CertificateRequest.find({ user: req.user.id }).sort({
      createdAt: -1,
    });
    res.json(requests);
  })
);

// ── GET /api/certificates/verify/:number ──────────────────────────────────
const CERT_NUMBER_REGEX = /^ARV\/\d{4}\/\d{4}$/;

router.get(
  "/verify/:number",
  publicGetLimiter,
  asyncHandler(async (req, res) => {
    const number = String(req.params.number || "").trim();
    if (!CERT_NUMBER_REGEX.test(number)) {
      return res.status(400).json({
        valid: false,
        message: "Invalid certificate number format",
      });
    }

    const cert = await CertificateRequest.findOne({
      certificateNumber: number,
      status: "approved",
    })
      .select("userName certificateType role programName durationStart durationEnd issuedAt")
      .lean();

    if (!cert) {
      return res.status(404).json({ valid: false });
    }

    return res.status(200).json({
      valid: true,
      userName: cert.userName,
      certificateType: cert.certificateType,
      role: cert.role,
      programName: cert.programName,
      durationStart: cert.durationStart,
      durationEnd: cert.durationEnd,
      issuedAt: cert.issuedAt,
    });
  })
);

module.exports = router;
