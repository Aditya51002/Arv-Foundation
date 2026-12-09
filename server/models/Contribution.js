const mongoose = require("mongoose");

const ContributionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  message: { type: String, required: true },
  types: [{ type: String }], // e.g., ["volunteer", "donate-food"]
  status: {
    type: String,
    enum: ["pending", "contacted", "completed"],
    default: "pending",
  },
  emailStatus: {
    type: String,
    enum: ["pending", "sent", "failed"],
    default: "pending",
  },
  emailError: {
    type: String,
    default: null,
  },
  consentAt: {
    type: Date,
    default: null,
  },
  createdAt: { type: Date, default: Date.now }
});

ContributionSchema.index({ createdAt: -1 });
ContributionSchema.index({ status: 1 });

module.exports = mongoose.model("Contribution", ContributionSchema);