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
  },
  { timestamps: true }
);

volunteerSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Volunteer", volunteerSchema);
