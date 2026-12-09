const express = require("express");
const router = express.Router();
const Image = require("../models/Image");
const { publicGetLimiter } = require("../middleware/rateLimiter");
const asyncHandler = require("../utils/asyncHandler");

router.use(publicGetLimiter);

const PREFIX_REGEX = /^[a-z0-9:-]{1,100}$/i;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// GET all images
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const images = await Image.find().sort({ createdAt: -1 });
    res.json(images);
  })
);

// GET images by placement prefix
router.get(
  "/placement/:prefix",
  asyncHandler(async (req, res) => {
    const { prefix } = req.params;
    if (!PREFIX_REGEX.test(prefix)) {
      return res.status(400).json({
        success: false,
        message: "Invalid placement prefix",
      });
    }

    const escaped = escapeRegex(prefix);
    const images = await Image.find({
      placement: { $regex: `^${escaped}` },
    });
    res.json(images);
  })
);

// GET all placed images
router.get(
  "/placed",
  asyncHandler(async (req, res) => {
    const images = await Image.find({
      placement: { $ne: null },
    }).sort({ placement: 1 });

    res.json(images);
  })
);

module.exports = router;
