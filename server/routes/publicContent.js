const express = require("express");
const router = express.Router();
const Content = require("../models/Content");
const { publicGetLimiter } = require("../middleware/rateLimiter");
const asyncHandler = require("../utils/asyncHandler");
const cache = require("../utils/cache");

router.use(publicGetLimiter);

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const content = await cache.getOrSet("content:all", async () => {
      const docs = await Content.find({}).lean();
      const map = {};
      docs.forEach((d) => {
        map[d.key] = { value: d.value, type: d.type };
      });
      return map;
    });
    res.set("Cache-Control", cache.PUBLIC_CACHE_CONTROL);
    res.json({ success: true, content });
  })
);

module.exports = router;
