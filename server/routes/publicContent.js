const express = require("express");
const router = express.Router();
const Content = require("../models/Content");
const { publicGetLimiter } = require("../middleware/rateLimiter");
const asyncHandler = require("../utils/asyncHandler");

router.use(publicGetLimiter);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const docs = await Content.find({}).lean();
    const content = {};
    docs.forEach((d) => {
      content[d.key] = { value: d.value, type: d.type };
    });
    res.json({ success: true, content });
  })
);

module.exports = router;
