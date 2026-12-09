const mongoose = require("mongoose");

const volunteerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    message: {
      type: String,
    },
    status: {
      type: String,
      enum: ["new", "contacted", "closed"],
      default: "new",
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
  },
  { timestamps: true }
);

volunteerSchema.index({ createdAt: -1 });
volunteerSchema.index({ status: 1 });

module.exports = mongoose.model("Volunteer", volunteerSchema);
