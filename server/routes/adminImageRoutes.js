const express = require("express");
const router = express.Router();
const Image = require("../models/Image");
const protectAdmin = require("../middleware/adminMiddleware");
const { uploadImage } = require("../middleware/uploadMiddleware");
const asyncHandler = require("../utils/asyncHandler");
const { parsePagination } = require("../utils/pagination");
const { destroyCloudinaryAsset } = require("../utils/cloudinaryHelper");
const cache = require("../utils/cache");
const { logAudit } = require("../utils/audit");

// GET all images (admin)
router.get(
  "/",
  protectAdmin,
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const [items, total] = await Promise.all([
      Image.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
      Image.countDocuments(),
    ]);
    res.json({ items, total, page, limit });
  })
);

// POST upload images
router.post(
  "/",
  protectAdmin,
  uploadImage.array("images", 20),
  asyncHandler(async (req, res) => {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: "No images provided" });
    }

    const imageDocs = req.files.map((file) => ({
      url: file.path,
      filename: file.filename, // public_id from Cloudinary
      size: file.size,
      title: file.originalname.replace(/\.[^/.]+$/, ""),
    }));

    const savedImages = await Image.insertMany(imageDocs);
    cache.clear("images:");
    await logAudit({
      adminId: req.adminId,
      action: "image.upload",
      targetType: "Image",
      meta: { count: savedImages.length },
    });
    res.status(201).json(savedImages);
  })
);

// DELETE image
router.delete(
  "/:id",
  protectAdmin,
  asyncHandler(async (req, res) => {
    const image = await Image.findByIdAndDelete(req.params.id);
    if (!image) {
      return res.status(404).json({ success: false, message: "Image not found" });
    }

    await destroyCloudinaryAsset(image.filename, image.url);
    cache.clear("images:");
    await logAudit({
      adminId: req.adminId,
      action: "image.delete",
      targetType: "Image",
      targetId: req.params.id,
    });
    res.json({ message: "Image deleted" });
  })
);

// UPDATE placement
router.patch(
  "/:id/placement",
  protectAdmin,
  asyncHandler(async (req, res) => {
    const { placement } = req.body;

    if (placement) {
      await Image.updateMany({ placement }, { $set: { placement: null } });
    }

    const image = await Image.findByIdAndUpdate(
      req.params.id,
      { placement },
      { new: true }
    );

    if (!image) {
      return res.status(404).json({ success: false, message: "Image not found" });
    }

    cache.clear("images:");
    res.json(image);
  })
);

module.exports = router;
