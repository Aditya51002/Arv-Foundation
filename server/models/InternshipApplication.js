const mongoose = require("mongoose");

const internshipSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    cityState: { type: String, required: true, trim: true, maxlength: 100 },
    qualification: { type: String, trim: true, maxlength: 100 },
    college: { type: String, required: true, trim: true, maxlength: 150 },
    fieldOfStudy: { type: String, required: true, trim: true, maxlength: 150 },
    availability: { type: String, trim: true, maxlength: 100 },
    duration: { type: String, trim: true, maxlength: 100 },
    motivation: { type: String, trim: true, maxlength: 2000 },
    areasOfInterest: { type: [String], required: true },
    resume: { type: String }, // Stores Cloudinary URL
    resumePublicId: { type: String, default: null },
    emailStatus: { type: String, enum: ["pending", "sent", "failed"], default: "pending" },
    emailError: { type: String, default: null },
    consentAt: { type: Date, default: null },
  },
  { timestamps: true }
);

internshipSchema.index({ createdAt: -1 });

module.exports = mongoose.model("InternshipApplication", internshipSchema);