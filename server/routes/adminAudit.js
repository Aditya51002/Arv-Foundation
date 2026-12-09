const express = require("express");
const router = express.Router();
const AuditLog = require("../models/AuditLog");
const protectAdmin = require("../middleware/adminMiddleware");
const requireRole = require("../middleware/requireRole");
const asyncHandler = require("../utils/asyncHandler");
const { parsePagination } = require("../utils/pagination");

router.use(protectAdmin, requireRole("owner"));

// GET /api/admin/audit
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const [items, total] = await Promise.all([
      AuditLog.find()
        .populate("adminId", "username email role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AuditLog.countDocuments(),
    ]);
    res.json({ items, total, page, limit });
  })
);

module.exports = router;
