const express = require("express");
const router = express.Router();
const Drive = require("../models/Drive");
const { publicGetLimiter } = require("../middleware/rateLimiter");
const asyncHandler = require("../utils/asyncHandler");

router.use(publicGetLimiter);

// GET /api/drives/public
router.get(
  "/public",
  asyncHandler(async (_req, res) => {
    const drives = await Drive.find({ active: true }).sort({ createdAt: -1 });
    res.json(drives);
  })
);

// GET /api/drives/latest
router.get(
  "/latest",
  asyncHandler(async (_req, res) => {
    const drive = await Drive.findOne({ active: true }).sort({ createdAt: -1 });
    res.json(drive);
  })
);

module.exports = router;
