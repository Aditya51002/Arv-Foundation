const express = require("express");
const router = express.Router();
const PartnershipProposal = require("../models/PartnershipProposal");
const protectAdmin = require("../middleware/adminMiddleware");
const requireRole = require("../middleware/requireRole");
const asyncHandler = require("../utils/asyncHandler");
const { parsePagination } = require("../utils/pagination");
const { logAudit } = require("../utils/audit");

// GET /api/admin/partnerships
router.get(
  "/",
  protectAdmin,
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const [proposals, total] = await Promise.all([
      PartnershipProposal.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
      PartnershipProposal.countDocuments(),
    ]);

    const items = proposals.map((p) => ({
      _id: p._id,
      organizationName: p.organizationName,
      contactPerson: p.contactName,
      email: p.email,
      phone: p.phone,
      location: p.location,
      focusCategories: Array.isArray(p.partnershipTypes) ? p.partnershipTypes : [],
      description: p.offerDetails,
      duration: p.duration,
      expectedScale: p.capacity,
      status: p.status || "new",
      emailStatus: p.emailStatus || "pending",
      emailError: p.emailError || null,
      createdAt: p.createdAt,
    }));

    return res.status(200).json({ items, total, page, limit });
  })
);

// PATCH /api/admin/partnerships/:id
router.patch(
  "/:id",
  protectAdmin,
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!status || !["new", "active", "inactive"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Valid status ('new', 'active', or 'inactive') is required",
      });
    }

    const updated = await PartnershipProposal.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Partnership proposal not found" });
    }

    return res.status(200).json({ message: "Status updated successfully", proposal: updated });
  })
);

// DELETE /api/admin/partnerships/:id
router.delete(
  "/:id",
  protectAdmin,
  requireRole("owner"),
  asyncHandler(async (req, res) => {
    const deleted = await PartnershipProposal.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Partnership proposal not found" });
    }
    await logAudit({
      adminId: req.adminId,
      action: "partnership.delete",
      targetType: "PartnershipProposal",
      targetId: req.params.id,
    });
    return res.status(200).json({ message: "Partnership proposal deleted successfully" });
  })
);

module.exports = router;
