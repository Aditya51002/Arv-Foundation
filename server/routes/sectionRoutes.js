const express = require("express");
const router = express.Router();
const Section = require("../models/Section");
const protectAdmin = require("../middleware/adminMiddleware");
const asyncHandler = require("../utils/asyncHandler");

// 🔓 GET ALL SECTIONS (public read)
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const sections = await Section.find().sort({ order: 1 });
    res.json(sections);
  })
);

// 🔒 UPDATE STATUS (Admin)
router.put(
  "/:id/toggle",
  protectAdmin,
  asyncHandler(async (req, res) => {
    const section = await Section.findById(req.params.id);

    if (!section) {
      return res.status(404).json({ success: false, message: "Section not found" });
    }

    section.status = section.status === "active" ? "hidden" : "active";
    await section.save();

    res.json(section);
  })
);

// 🔒 MOVE SECTION (Admin)
router.put(
  "/:id/move",
  protectAdmin,
  asyncHandler(async (req, res) => {
    const { direction } = req.body;

    const current = await Section.findById(req.params.id);
    if (!current) {
      return res.status(404).json({ success: false, message: "Section not found" });
    }

    const swapWith = await Section.findOne({
      order: direction === "up" ? current.order - 1 : current.order + 1,
    });

    if (!swapWith) {
      return res.json({ message: "Cannot move" });
    }

    const temp = current.order;
    current.order = swapWith.order;
    swapWith.order = temp;

    await current.save();
    await swapWith.save();

    res.json({ message: "Moved successfully" });
  })
);

module.exports = router;
