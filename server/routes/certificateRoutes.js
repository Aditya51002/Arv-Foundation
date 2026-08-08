const express = require("express");
const router = express.Router();
const { body, validationResult } = require("express-validator");
const CertificateRequest = require("../models/CertificateRequest");
const protectUser = require("../middleware/authMiddleware");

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
    .isIn(["appreciation", "participation", "internship", "volunteering"])
    .withMessage("Certificate type must be one of: appreciation, participation, internship, volunteering"),

  body("role")
    .trim()
    .notEmpty().withMessage("Role is required")
    .isIn(["Volunteer", "Intern", "Event Coordinator", "Social Worker"])
    .withMessage("Role must be one of: Volunteer, Intern, Event Coordinator, Social Worker"),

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
];

// ── POST /api/certificates/request ────────────────────────────────────────
router.post(
  "/request",
  protectUser,
  certificateRequestValidators,
  async (req, res) => {
    // Return clean 400 with first validation error — never let a ValidationError
    // bubble into a raw 500.
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: errors.array()[0].msg,
        errors: errors.array(),
      });
    }

    try {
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
        // status defaults to "pending"
      });

      await newRequest.save();

      res.status(201).json({
        message: "Certificate request submitted successfully",
        data: newRequest,
      });
    } catch (err) {
      console.error("Certificate request error:", err.message);
      res.status(500).json({ message: "Server error", error: err.message });
    }
  }
);

// ── GET /api/certificates/my-requests ─────────────────────────────────────
router.get("/my-requests", protectUser, async (req, res) => {
  try {
    const requests = await CertificateRequest.find({ user: req.user.id }).sort({
      createdAt: -1,
    });
    res.json(requests);
  } catch (err) {
    console.error("Fetch my-requests error:", err.message);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;
