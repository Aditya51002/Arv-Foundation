const express = require("express");
const router = express.Router();
const Contribution = require("../models/Contribution");
const protectAdmin = require("../middleware/adminMiddleware");
const asyncHandler = require("../utils/asyncHandler");

// GET /api/admin/contributions
router.get(
  "/",
  protectAdmin,
  asyncHandler(async (_req, res) => {
    const contributions = await Contribution.find().sort({ createdAt: -1 });

    const data = contributions.map((c) => ({
      _id: c._id,
      fullName: c.name,
      email: c.email,
      phone: c.phone,
      message: c.message,
      amount: null,
      paymentId: Array.isArray(c.types) ? c.types.join(", ") : "",
      date: c.createdAt,
      status: c.status === "completed" ? "success" : "pending",
    }));

    return res.status(200).json(data);
  })
);

module.exports = router;
