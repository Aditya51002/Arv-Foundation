const express = require("express");
const router = express.Router();
const Contribution = require("../models/Contribution");
const protectAdmin = require("../middleware/adminMiddleware");
const requireRole = require("../middleware/requireRole");
const asyncHandler = require("../utils/asyncHandler");
const { parsePagination } = require("../utils/pagination");
const { logAudit } = require("../utils/audit");

// GET /api/admin/contributions
router.get(
  "/",
  protectAdmin,
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const [contributions, total] = await Promise.all([
      Contribution.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
      Contribution.countDocuments(),
    ]);

    const items = contributions.map((c) => ({
      _id: c._id,
      fullName: c.name,
      email: c.email,
      phone: c.phone,
      message: c.message,
      types: Array.isArray(c.types) ? c.types : [],
      date: c.createdAt,
      status: c.status || "pending",
      emailStatus: c.emailStatus || "pending",
      emailError: c.emailError || null,
    }));

    return res.status(200).json({ items, total, page, limit });
  })
);

// PATCH /api/admin/contributions/:id
router.patch(
  "/:id",
  protectAdmin,
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!status || !["pending", "contacted", "completed"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Valid status ('pending', 'contacted', or 'completed') is required",
      });
    }

    const updated = await Contribution.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Contribution not found" });
    }

    return res.status(200).json({
      message: "Status updated successfully",
      contribution: {
        _id: updated._id,
        fullName: updated.name,
        email: updated.email,
        phone: updated.phone,
        message: updated.message,
        types: Array.isArray(updated.types) ? updated.types : [],
        date: updated.createdAt,
        status: updated.status,
      },
    });
  })
);

// DELETE /api/admin/contributions/:id
router.delete(
  "/:id",
  protectAdmin,
  requireRole("owner"),
  asyncHandler(async (req, res) => {
    const deleted = await Contribution.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Contribution not found" });
    }
    await logAudit({
      adminId: req.adminId,
      action: "contribution.delete",
      targetType: "Contribution",
      targetId: req.params.id,
    });
    return res.status(200).json({ message: "Contribution deleted successfully" });
  })
);

module.exports = router;
