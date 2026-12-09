const express = require("express");
const router = express.Router();
const InternshipApplication = require("../models/InternshipApplication");
const protectAdmin = require("../middleware/adminMiddleware");
const asyncHandler = require("../utils/asyncHandler");
const { parsePagination } = require("../utils/pagination");
const { destroyCloudinaryAsset } = require("../utils/cloudinaryHelper");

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
      resumeUrl: app.resume,
      appliedDate: app.createdAt,
      emailStatus: app.emailStatus || "pending",
      emailError: app.emailError || null,
    }));

    return res.status(200).json({ items, total, page, limit });
  })
);

// DELETE /api/admin/internships/:id
router.delete(
  "/:id",
  protectAdmin,
  asyncHandler(async (req, res) => {
    const deleted = await InternshipApplication.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Internship application not found" });
    }
    await destroyCloudinaryAsset(deleted.resumePublicId, deleted.resume, "raw");
    return res.status(200).json({ message: "Internship application deleted successfully" });
  })
);

module.exports = router;
