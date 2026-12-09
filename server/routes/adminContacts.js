const express = require("express");
const router = express.Router();
const Contact = require("../models/Contact");
const protectAdmin = require("../middleware/adminMiddleware");
const requireRole = require("../middleware/requireRole");
const asyncHandler = require("../utils/asyncHandler");
const { parsePagination } = require("../utils/pagination");
const { logAudit } = require("../utils/audit");

router.use(protectAdmin);

// GET /api/admin/contacts
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const [items, total] = await Promise.all([
      Contact.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
      Contact.countDocuments(),
    ]);
    res.json({ items, total, page, limit });
  })
);

// PATCH /api/admin/contacts/:id
router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!status || !["new", "contacted", "closed"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Valid status ('new', 'contacted', or 'closed') is required",
      });
    }

    const updated = await Contact.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: "Contact not found" });
    }

    res.json({ message: "Status updated successfully", item: updated });
  })
);

// DELETE /api/admin/contacts/:id
router.delete(
  "/:id",
  requireRole("owner"),
  asyncHandler(async (req, res) => {
    const deleted = await Contact.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Contact not found" });
    }
    await logAudit({
      adminId: req.adminId,
      action: "contact.delete",
      targetType: "Contact",
      targetId: req.params.id,
    });
    res.json({ message: "Contact deleted successfully" });
  })
);

module.exports = router;
