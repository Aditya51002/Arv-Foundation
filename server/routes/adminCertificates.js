const express = require("express");
const router = express.Router();
const CertificateRequest = require("../models/CertificateRequest");
const protectAdmin = require("../middleware/adminMiddleware");

// Apply admin protection to all routes in this file
router.use(protectAdmin);

// ── Helper: generate a unique certificate number ───────────────────────────
/**
 * Generates a certificate number of the form ARV/<YYYY>/<NNN>.
 * The sequence NNN counts documents that already have a certificateNumber
 * with this year's prefix, then increments by 1.
 * This is safe for low-volume NGO usage; for high concurrency a DB counter
 * collection with findOneAndUpdate would be needed.
 */
async function generateCertificateNumber() {
  const year = new Date().getFullYear();
  const prefix = `ARV/${year}/`;
  const count = await CertificateRequest.countDocuments({
    certificateNumber: { $regex: `^${prefix}` },
  });
  const sequence = String(count + 1).padStart(4, "0"); // e.g. "0001"
  return `${prefix}${sequence}`;
}

// ── GET /api/admin/certificates ────────────────────────────────────────────
router.get("/", async (req, res) => {
  try {
    const requests = await CertificateRequest.find().sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// ── PATCH /api/admin/certificates/:id/status ──────────────────────────────
router.patch("/:id/status", async (req, res) => {
  try {
    const { status, placeOfIssue, signatoryName, signatoryDesignation } =
      req.body;

    if (!["pending", "approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    // Build the update incrementally so we never overwrite existing cert data
    const updateFields = { status };

    if (status === "approved") {
      // Fetch current document to check for idempotency
      const existing = await CertificateRequest.findById(req.params.id);
      if (!existing) {
        return res
          .status(404)
          .json({ message: "Certificate request not found" });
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
        .json({ message: "Certificate request not found" });
    }

    res.json(updatedRequest);
  } catch (err) {
    console.error("Admin cert status update error:", err.message);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// ── DELETE /api/admin/certificates/:id ────────────────────────────────────
router.delete("/:id", async (req, res) => {
  try {
    const deletedRequest = await CertificateRequest.findByIdAndDelete(
      req.params.id
    );
    if (!deletedRequest) {
      return res
        .status(404)
        .json({ message: "Certificate request not found" });
    }
    res.json({ message: "Request deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;
