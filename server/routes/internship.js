const express = require("express");
const router = express.Router();
const InternshipApplication = require("../models/InternshipApplication");
const { uploadResume } = require("../middleware/uploadMiddleware");
const { body } = require("express-validator");
const { requireConsent } = require("../middleware/validate");
const {
  validateWithUploadCleanup,
  cleanupOnError,
} = require("../middleware/cleanupUploadOnError");
const { formLimiter } = require("../middleware/rateLimiter");
const asyncHandler = require("../utils/asyncHandler");
const { sendInternshipEmails } = require("../services/mailer");

router.post(
  "/apply",
  formLimiter,
  uploadResume.single("resume"),
  [
    body("fullName").trim().notEmpty().withMessage("Full name is required").isLength({ max: 100 }),
    body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
    body("phone").trim().notEmpty().withMessage("Phone is required").isLength({ max: 20 }),
    body("cityState").trim().notEmpty().withMessage("City/State is required").isLength({ max: 100 }),
    body("qualification").optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
    body("college").trim().notEmpty().withMessage("College is required").isLength({ max: 150 }),
    body("fieldOfStudy").trim().notEmpty().withMessage("Field of study is required").isLength({ max: 150 }),
    body("availability").optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
    body("duration").optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
    body("motivation").optional({ checkFalsy: true }).trim().isLength({ max: 2000 }),
    // areasOfInterest is a JSON string or comma-separated string because it's multipart/form-data
    body("areasOfInterest").trim().notEmpty().withMessage("Areas of interest are required").isLength({ max: 1000 }),
    requireConsent,
  ],
  validateWithUploadCleanup("raw"),
  asyncHandler(async (req, res) => {
    const resumeUrl = req.file ? req.file.path : null;
    const resumePublicId = req.file ? req.file.filename : null;
    const parsedAreas = (() => {
      const raw = req.body.areasOfInterest;
      if (Array.isArray(raw)) return raw;
      if (typeof raw !== "string" || !raw.trim()) return [];
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [String(parsed)];
      } catch {
        return raw
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);
      }
    })();

    const {
      fullName,
      email,
      phone,
      cityState,
      qualification,
      college,
      fieldOfStudy,
      availability,
      duration,
      motivation,
    } = req.body;

    const newApplication = new InternshipApplication({
      fullName,
      email,
      phone,
      cityState,
      qualification,
      college,
      fieldOfStudy,
      availability,
      duration,
      motivation,
      areasOfInterest: parsedAreas,
      resume: resumeUrl,
      resumePublicId,
      consentAt: new Date(),
    });

    await newApplication.save();

    res.status(201).json({ success: true, message: "Application submitted successfully" });

    void sendInternshipEmails({
      fullName: newApplication.fullName,
      email: newApplication.email,
      hasResume: Boolean(resumePublicId || resumeUrl),
      docId: newApplication._id,
      model: InternshipApplication,
    });
  })
);

router.use(cleanupOnError("raw"));

module.exports = router;
