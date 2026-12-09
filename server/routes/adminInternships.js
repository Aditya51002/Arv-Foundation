const express = require("express");
const router = express.Router();
const InternshipApplication = require("../models/InternshipApplication");
const protectAdmin = require("../middleware/adminMiddleware");
const asyncHandler = require("../utils/asyncHandler");

// GET /api/admin/internships
router.get(
  "/",
  protectAdmin,
  asyncHandler(async (_req, res) => {
    const applications = await InternshipApplication.find().sort({ createdAt: -1 });

    const data = applications.map((app) => ({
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
    }));

    return res.status(200).json(data);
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
    return res.status(200).json({ message: "Internship application deleted successfully" });
  })
);

module.exports = router;
