const express = require("express");
const router = express.Router();
const Drive = require("../models/Drive");
const protectAdmin = require("../middleware/adminMiddleware");
const { uploadImage } = require("../middleware/uploadMiddleware");
const asyncHandler = require("../utils/asyncHandler");

// ─────────────────────────────
// 🔓 PUBLIC ROUTES (No Token)
// ─────────────────────────────

router.get(
  "/public",
  asyncHandler(async (req, res) => {
    const drives = await Drive.find({ active: true }).sort({ createdAt: -1 });
    res.json(drives);
  })
);

router.get(
  "/latest",
  asyncHandler(async (req, res) => {
    const drive = await Drive.findOne({ active: true }).sort({ createdAt: -1 });
    res.json(drive);
  })
);

// ─────────────────────────────
// 🔒 ADMIN ROUTES (Token Required)
// ─────────────────────────────

router.get(
  "/",
  protectAdmin,
  asyncHandler(async (req, res) => {
    const drives = await Drive.find().sort({ createdAt: -1 });
    res.json(drives);
  })
);

router.post(
  "/",
  protectAdmin,
  uploadImage.single("image"),
  asyncHandler(async (req, res) => {
    const drive = new Drive({
      category: req.body.category,
      location: req.body.location,
      description: req.body.description,
      dateTime: req.body.dateTime,
      image: req.file ? req.file.path : null,
      createdBy: req.adminId,
    });
    await drive.save();
    res.status(201).json(drive);
  })
);

router.put(
  "/toggle/:id",
  protectAdmin,
  asyncHandler(async (req, res) => {
    const drive = await Drive.findById(req.params.id);
    if (!drive) {
      return res.status(404).json({ success: false, message: "Drive not found" });
    }

    drive.active = !drive.active;
    await drive.save();
    res.json(drive);
  })
);

router.delete(
  "/:id",
  protectAdmin,
  asyncHandler(async (req, res) => {
    const drive = await Drive.findByIdAndDelete(req.params.id);
    if (!drive) {
      return res.status(404).json({ success: false, message: "Drive not found" });
    }
    res.json({ message: "Drive deleted successfully" });
  })
);

module.exports = router;