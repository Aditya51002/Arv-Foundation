const express = require("express");
const router = express.Router();
const { body } = require("express-validator");
const Drive = require("../models/Drive");
const protectAdmin = require("../middleware/adminMiddleware");
const { uploadImage } = require("../middleware/uploadMiddleware");
const {
  validateWithUploadCleanup,
  cleanupOnError,
} = require("../middleware/cleanupUploadOnError");
const asyncHandler = require("../utils/asyncHandler");
const { parsePagination } = require("../utils/pagination");
const { destroyCloudinaryAsset } = require("../utils/cloudinaryHelper");
const cache = require("../utils/cache");
const { logAudit } = require("../utils/audit");

const createDriveValidators = [
  body("category")
    .trim()
    .notEmpty()
    .withMessage("Category is required")
    .isLength({ max: 100 })
    .withMessage("Category too long"),
  body("location")
    .trim()
    .notEmpty()
    .withMessage("Location is required")
    .isLength({ max: 200 })
    .withMessage("Location too long"),
  body("description")
    .trim()
    .notEmpty()
    .withMessage("Description is required")
    .isLength({ max: 2000 })
    .withMessage("Description too long"),
  body("dateTime")
    .notEmpty()
    .withMessage("Date and time are required")
    .isISO8601()
    .withMessage("Valid ISO date and time are required"),
];

const editDriveValidators = [
  body("category")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Category cannot be empty")
    .isLength({ max: 100 })
    .withMessage("Category too long"),
  body("location")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Location cannot be empty")
    .isLength({ max: 200 })
    .withMessage("Location too long"),
  body("description")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Description cannot be empty")
    .isLength({ max: 2000 })
    .withMessage("Description too long"),
  body("dateTime")
    .optional()
    .isISO8601()
    .withMessage("Valid ISO date and time are required"),
  body("active")
    .optional()
    .isBoolean()
    .withMessage("Active must be a boolean")
    .toBoolean(),
];

router.use(protectAdmin);

// GET /api/admin/drives
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.active === "true") {
      filter.active = true;
    } else if (req.query.active === "false") {
      filter.active = false;
    }

    const { page, limit, skip } = parsePagination(req.query);
    const [items, total] = await Promise.all([
      Drive.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Drive.countDocuments(filter),
    ]);
    res.json({ items, total, page, limit });
  })
);

// POST /api/admin/drives
router.post(
  "/",
  uploadImage.single("image"),
  createDriveValidators,
  validateWithUploadCleanup("image"),
  asyncHandler(async (req, res) => {
    const drive = new Drive({
      category: req.body.category,
      location: req.body.location,
      description: req.body.description,
      dateTime: req.body.dateTime,
      image: req.file ? req.file.path : null,
      imagePublicId: req.file ? req.file.filename : null,
      createdBy: req.adminId,
    });
    await drive.save();
    cache.clear("drives:");
    await logAudit({
      adminId: req.adminId,
      action: "drive.create",
      targetType: "Drive",
      targetId: drive._id,
      meta: { category: drive.category },
    });
    res.status(201).json(drive);
  })
);

// PUT /api/admin/drives/toggle/:id
router.put(
  "/toggle/:id",
  asyncHandler(async (req, res) => {
    const drive = await Drive.findById(req.params.id);
    if (!drive) {
      return res.status(404).json({ success: false, message: "Drive not found" });
    }

    drive.active = !drive.active;
    await drive.save();
    cache.clear("drives:");
    await logAudit({
      adminId: req.adminId,
      action: "drive.toggle",
      targetType: "Drive",
      targetId: drive._id,
      meta: { active: drive.active },
    });
    res.json(drive);
  })
);

// PUT /api/admin/drives/:id
router.put(
  "/:id",
  uploadImage.single("image"),
  editDriveValidators,
  validateWithUploadCleanup("image"),
  asyncHandler(async (req, res) => {
    const drive = await Drive.findById(req.params.id);
    if (!drive) {
      if (req.file) {
        await destroyCloudinaryAsset(req.file.filename, req.file.path);
      }
      return res.status(404).json({ success: false, message: "Drive not found" });
    }

    const { category, location, description, dateTime, active } = req.body;
    if (category !== undefined) drive.category = category;
    if (location !== undefined) drive.location = location;
    if (description !== undefined) drive.description = description;
    if (dateTime !== undefined) drive.dateTime = dateTime;
    if (active !== undefined) drive.active = active;

    if (req.file) {
      await destroyCloudinaryAsset(drive.imagePublicId, drive.image);
      drive.image = req.file.path;
      drive.imagePublicId = req.file.filename;
    }

    await drive.save();
    cache.clear("drives:");
    await logAudit({
      adminId: req.adminId,
      action: "drive.edit",
      targetType: "Drive",
      targetId: drive._id,
    });
    res.json(drive);
  })
);

// DELETE /api/admin/drives/:id
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const drive = await Drive.findByIdAndDelete(req.params.id);
    if (!drive) {
      return res.status(404).json({ success: false, message: "Drive not found" });
    }

    await destroyCloudinaryAsset(drive.imagePublicId, drive.image);
    cache.clear("drives:");
    await logAudit({
      adminId: req.adminId,
      action: "drive.delete",
      targetType: "Drive",
      targetId: req.params.id,
    });
    res.json({ message: "Drive deleted successfully" });
  })
);

router.use(cleanupOnError("image"));

module.exports = router;
