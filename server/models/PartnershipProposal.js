const mongoose = require("mongoose");

const partnershipSchema = new mongoose.Schema({
  organizationName: { type: String, required: true },
  contactName: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  location: { type: String, required: true },
  offerDetails: { type: String, required: true },
  duration: { type: String },
  capacity: { type: String },
  partnershipTypes: { type: [String], required: true },
  status: { type: String, enum: ['new', 'active', 'inactive'], default: 'new' },
  emailStatus: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending' },
  emailError: { type: String, default: null },
  consentAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now }
});

partnershipSchema.index({ createdAt: -1 });
partnershipSchema.index({ status: 1 });

module.exports = mongoose.model("PartnershipProposal", partnershipSchema);
