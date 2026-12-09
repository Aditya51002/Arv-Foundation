const express = require("express");
const router = express.Router();
const Subscriber = require("../models/Subscriber");
const protectAdmin = require("../middleware/adminMiddleware");
const requireRole = require("../middleware/requireRole");
const asyncHandler = require("../utils/asyncHandler");
const { parsePagination } = require("../utils/pagination");
const { logAudit } = require("../utils/audit");

function escapeCsvCell(value) {
  let str = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

router.use(protectAdmin);

// GET /api/admin/subscribers/export.csv
router.get(
  "/export.csv",
  requireRole("owner"),
  asyncHandler(async (req, res) => {
    const subscribers = await Subscriber.find().sort({ subscribedAt: -1 }).lean();
    const header = "email,active,subscribedAt";
    const rows = subscribers.map((s) =>
      [
        escapeCsvCell(s.email),
        escapeCsvCell(s.active ? "true" : "false"),
        escapeCsvCell(s.subscribedAt ? new Date(s.subscribedAt).toISOString() : ""),
      ].join(",")
    );
    const csv = [header, ...rows].join("\n");

    await logAudit({
      adminId: req.adminId,
      action: "subscribers.export",
      targetType: "Subscriber",
      meta: { count: subscribers.length },
    });

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="subscribers.csv"');
    res.status(200).send(csv);
  })
);

// GET /api/admin/subscribers
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const [items, total] = await Promise.all([
      Subscriber.find().sort({ subscribedAt: -1 }).skip(skip).limit(limit),
      Subscriber.countDocuments(),
    ]);
    res.json({ items, total, page, limit });
  })
);

// PATCH /api/admin/subscribers/:id (toggle active)
router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const subscriber = await Subscriber.findById(req.params.id);
    if (!subscriber) {
      return res.status(404).json({ success: false, message: "Subscriber not found" });
    }

    subscriber.active =
      typeof req.body?.active === "boolean" ? req.body.active : !subscriber.active;
    await subscriber.save();

    res.json({ message: "Subscriber updated successfully", item: subscriber });
  })
);

module.exports = router;
