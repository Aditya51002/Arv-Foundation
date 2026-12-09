const express = require("express");
const router = express.Router();
const CertificateRequest = require("../models/CertificateRequest");
const Counter = require("../models/Counter");
const protectAdmin = require("../middleware/adminMiddleware");
const requireRole = require("../middleware/requireRole");
const asyncHandler = require("../utils/asyncHandler");
const { parsePagination } = require("../utils/pagination");
const { logAudit } = require("../utils/audit");

// Apply admin protection to all routes in this file
router.use(protectAdmin);

// ── Helper: generate a unique certificate number ───────────────────────────
async function generateCertificateNumber() {
  const year = new Date().getFullYear();
  const counterId = `cert-${year}`;
  const existingCounter = await Counter.findById(counterId).lean();

  if (!existingCounter) {
    const highest = await CertificateRequest.findOne({
      certificateNumber: { $regex: `^ARV/${year}/` },
    })
      .sort({ certificateNumber: -1 })
      .select("certificateNumber")
      .lean();

    let start = 0;
    if (highest && highest.certificateNumber) {
      const seqPart = highest.certificateNumber.split("/")[2];
      const parsed = Number.parseInt(seqPart, 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        start = parsed;
      }
    }

    try {
      await Counter.updateOne(
        { _id: counterId },
        { $setOnInsert: { seq: start } },
        { upsert: true }
      );
    } catch (err) {
      if (err.code !== 11000) {
        throw err;
      }
    }
  }

  const counter = await Counter.findOneAndUpdate(
    { _id: counterId },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );
  const sequence = String(counter.seq).padStart(4, "0"); // e.g. "0001"
  return `ARV/${year}/${sequence}`;
}

// ── GET /api/admin/certificates ────────────────────────────────────────────
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const [items, total] = await Promise.all([
      CertificateRequest.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
      CertificateRequest.countDocuments(),
    ]);
    res.json({ items, total, page, limit });
  })
);

// ── PATCH /api/admin/certificates/:id/status ──────────────────────────────
router.patch(
  "/:id/status",
  asyncHandler(async (req, res) => {
    const { status, placeOfIssue, signatoryName, signatoryDesignation } =
      req.body;

    if (!["pending", "approved", "rejected"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status value" });
    }

    // Build the update incrementally so we never overwrite existing cert data
    const updateFields = { status };

    if (status === "approved") {
      // Fetch current document to check for idempotency
      const existing = await CertificateRequest.findById(req.params.id);
      if (!existing) {
        return res
          .status(404)
          .json({ success: false, message: "Certificate request not found" });
      }

      // Only set issuedAt and certificateNumber on first approval
      if (!existing.issuedAt) {
        updateFields.issuedAt = new Date();
      }
      if (!existing.certificateNumber) {
        updateFields.certificateNumber = await generateCertificateNumber();
      }

      // Always allow admin to update signatory/place fields (they may correct them)
      if (placeOfIssue !== undefined && placeOfIssue !== "") {
        updateFields.placeOfIssue = placeOfIssue;
      }
      if (signatoryName !== undefined && signatoryName !== "") {
        updateFields.signatoryName = signatoryName;
      }
      if (signatoryDesignation !== undefined && signatoryDesignation !== "") {
        updateFields.signatoryDesignation = signatoryDesignation;
      }
    }

    const updatedRequest = await CertificateRequest.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true }
    );

    if (!updatedRequest) {
      return res
        .status(404)
        .json({ success: false, message: "Certificate request not found" });
    }

    if (status === "approved" || status === "rejected") {
      await logAudit({
        adminId: req.adminId,
        action: `certificate.${status}`,
        targetType: "CertificateRequest",
        targetId: updatedRequest._id,
        meta: updatedRequest.certificateNumber
          ? { certificateNumber: updatedRequest.certificateNumber }
          : null,
      });
    }

    res.json(updatedRequest);
  })
);

// ── DELETE /api/admin/certificates/:id ────────────────────────────────────
router.delete(
  "/:id",
  requireRole("owner"),
  asyncHandler(async (req, res) => {
    const deletedRequest = await CertificateRequest.findByIdAndDelete(
      req.params.id
    );
    if (!deletedRequest) {
      return res
        .status(404)
        .json({ success: false, message: "Certificate request not found" });
    }
    await logAudit({
      adminId: req.adminId,
      action: "certificate.delete",
      targetType: "CertificateRequest",
      targetId: req.params.id,
      meta: { certificateNumber: deletedRequest.certificateNumber || null },
    });
    res.json({ message: "Request deleted successfully" });
  })
);

module.exports = router;
