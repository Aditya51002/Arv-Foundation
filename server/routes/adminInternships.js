const express = require("express");
const router = express.Router();
const InternshipApplication = require("../models/InternshipApplication");
const protectAdmin = require("../middleware/adminMiddleware");
const requireRole = require("../middleware/requireRole");
const { cloudinary } = require("../middleware/uploadMiddleware");
const asyncHandler = require("../utils/asyncHandler");
const { parsePagination } = require("../utils/pagination");
const { logAudit } = require("../utils/audit");
const {
  destroyCloudinaryAsset,
  derivePublicIdFromUrl,
} = require("../utils/cloudinaryHelper");

// GET /api/admin/internships
router.get(
  "/",
  protectAdmin,
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const [applications, total] = await Promise.all([
      InternshipApplication.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
      InternshipApplication.countDocuments(),
    ]);

    const items = applications.map((app) => ({
      _id: app._id,
      fullName: app.fullName,
      email: app.email,
      phone: app.phone,
      city: app.cityState || "",
      college: app.college,
      fieldOfStudy: app.fieldOfStudy,
      areaOfInterest: Array.isArray(app.areasOfInterest)
        ? app.areasOfInterest.join(", ")
        : "",
      preferredDuration: app.duration,
      availability: app.availability,
      hasResume: Boolean(app.resumePublicId || app.resume),
      appliedDate: app.createdAt,
      emailStatus: app.emailStatus || "pending",
      emailError: app.emailError || null,
    }));

    return res.status(200).json({ items, total, page, limit });
  })
);

// GET /api/admin/internships/:id/resume — short-lived signed URL for private resumes
router.get(
  "/:id/resume",
  protectAdmin,
  asyncHandler(async (req, res) => {
    const application = await InternshipApplication.findById(req.params.id).lean();
    if (!application) {
      return res.status(404).json({ success: false, message: "Internship application not found" });
    }
    if (!application.resumePublicId && !application.resume) {
      return res.status(404).json({ success: false, message: "No resume attached" });
    }

    // Legacy public uploads saved before switching resumes to authenticated delivery
    if (
      application.resume &&
      application.resume.includes("/upload/") &&
      !application.resume.includes("/authenticated/")
    ) {
      return res.json({ url: application.resume, legacy: true });
    }

    const publicId =
      application.resumePublicId || derivePublicIdFromUrl(application.resume, "raw");
    if (!publicId) {
      return res.status(404).json({ success: false, message: "Resume asset unavailable" });
    }

    const expiresAt = Math.floor(Date.now() / 1000) + 10 * 60; // 10 minutes
    const signedUrl = cloudinary.utils.private_download_url(publicId, "", {
      resource_type: "raw",
      type: "authenticated",
      expires_at: expiresAt,
    });

    return res.json({ url: signedUrl, expiresAt });
  })
);

// DELETE /api/admin/internships/:id
router.delete(
  "/:id",
  protectAdmin,
  requireRole("owner"),
  asyncHandler(async (req, res) => {
    const deleted = await InternshipApplication.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Internship application not found" });
    }
    await destroyCloudinaryAsset(deleted.resumePublicId, deleted.resume, "raw");
    await logAudit({
      adminId: req.adminId,
      action: "internship.delete",
      targetType: "InternshipApplication",
      targetId: req.params.id,
    });
    return res.status(200).json({ message: "Internship application deleted successfully" });
  })
);

module.exports = router;
