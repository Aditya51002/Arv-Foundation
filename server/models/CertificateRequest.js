const mongoose = require("mongoose");

const certificateRequestSchema = new mongoose.Schema({
  // ── User reference ─────────────────────────────────────────────────────────
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  // ── Recipient info (provided by user at request time) ──────────────────────
  userName: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
  },

  // ── Certificate classification ─────────────────────────────────────────────
  /**
   * certificateType keys must match ngoConfig.CERTIFICATE_TYPES keys.
   * Legacy values (Volunteer, Internship, Donation, Other) are kept as valid
   * enum values so existing MongoDB documents are not invalidated.
   */
  certificateType: {
    type: String,
    required: true,
    enum: [
      "appreciation",
      "participation",
      "internship",
      "volunteering",
      // Legacy values — kept for backward compatibility with existing records
      "Volunteer",
      "Internship",
      "Donation",
      "Other",
    ],
    default: "volunteering",
  },

  // ── Role & Programme (provided by user at request time) ────────────────────
  role: {
    type: String,
    required: true,
    enum: ["Volunteer", "Intern", "Event Coordinator", "Social Worker"],
  },
  programName: {
    type: String,
    required: true,
    trim: true,
  },

  // ── Duration (provided by user at request time) ────────────────────────────
  durationStart: {
    type: Date,
    required: true,
  },
  durationEnd: {
    type: Date,
    required: true,
  },

  // ── Description of work (provided by user, required) ──────────────────────
  description: {
    type: String,
    required: true,
    trim: true,
  },

  // ── Workflow status ────────────────────────────────────────────────────────
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
  },

  // ── Fields set by admin on approval ───────────────────────────────────────
  /**
   * Unique certificate number, assigned on approval.
   * sparse: true allows multiple null values (pending/rejected docs) without
   * violating the unique constraint.
   */
  certificateNumber: {
    type: String,
    unique: true,
    sparse: true,
  },
  issuedAt: {
    type: Date,
  },
  placeOfIssue: {
    type: String,
    trim: true,
  },
  signatoryName: {
    type: String,
    trim: true,
  },
  signatoryDesignation: {
    type: String,
    trim: true,
  },

  // ── Timestamps ─────────────────────────────────────────────────────────────
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

certificateRequestSchema.index({ createdAt: -1 });
certificateRequestSchema.index({ status: 1 });
certificateRequestSchema.index({ user: 1 });

module.exports = mongoose.model("CertificateRequest", certificateRequestSchema);
