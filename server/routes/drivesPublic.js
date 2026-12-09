const express = require("express");
const router = express.Router();
const Drive = require("../models/Drive");
const { publicGetLimiter } = require("../middleware/rateLimiter");
const asyncHandler = require("../utils/asyncHandler");
const cache = require("../utils/cache");

router.use(publicGetLimiter);

// GET /api/drives/public
router.get(
  "/public",
  asyncHandler(async (_req, res) => {
    const drives = await cache.getOrSet("drives:public", () =>
      Drive.find({ active: true }).sort({ createdAt: -1 }).lean()
    );
    res.set("Cache-Control", cache.PUBLIC_CACHE_CONTROL);
    res.json(drives);
  })
);

// GET /api/drives/latest
router.get(
  "/latest",
  asyncHandler(async (_req, res) => {
    const drive = await cache.getOrSet("drives:latest", () =>
      Drive.findOne({ active: true }).sort({ createdAt: -1 }).lean()
    );
    res.set("Cache-Control", cache.PUBLIC_CACHE_CONTROL);
    res.json(drive);
  })
);

module.exports = router;
