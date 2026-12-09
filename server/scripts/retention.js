const dotenv = require("dotenv");
const mongoose = require("mongoose");
const cloudinary = require("cloudinary").v2;

const Contact = require("../models/Contact");
const Volunteer = require("../models/Volunteer");
const InternshipApplication = require("../models/InternshipApplication");
const PartnershipProposal = require("../models/PartnershipProposal");
const Contribution = require("../models/Contribution");

function computeCutoffDate(retentionMonths = 24) {
  const months = Number.isFinite(retentionMonths) && retentionMonths > 0 ? retentionMonths : 24;
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - months);
  return cutoff;
}

async function destroyResumeIfAny(appDoc) {
  const url = appDoc.resume;
  const isAuth = typeof url === "string" && url.includes("/authenticated/");
  let publicId = appDoc.resumePublicId;
  if (!publicId && typeof url === "string") {
    const match = url.match(/\/(?:upload|authenticated)\/(?:v\d+\/)?(.+)$/i);
    publicId = match ? match[1] : null;
  }
  if (!publicId) return;

  try {
    const opts = isAuth
      ? { resource_type: "raw", type: "authenticated" }
      : { resource_type: "raw" };
    await cloudinary.uploader.destroy(publicId, opts);
  } catch (err) {
    console.error(`Retention: failed to destroy resume (${publicId}):`, err.message);
  }
}

async function runRetention({
  apply = false,
  retentionMonths = parseInt(process.env.RETENTION_MONTHS || "24", 10),
} = {}) {
  const cutoff = computeCutoffDate(retentionMonths);

  const contactFilter = { status: "closed", createdAt: { $lt: cutoff } };
  const volunteerFilter = { status: "closed", createdAt: { $lt: cutoff } };
  const partnershipFilter = { status: "inactive", createdAt: { $lt: cutoff } };
  const contributionFilter = { status: "completed", createdAt: { $lt: cutoff } };
  const internshipFilter = { createdAt: { $lt: cutoff } };

  const [contacts, volunteers, internships, partnerships, contributions] = await Promise.all([
    Contact.countDocuments(contactFilter),
    Volunteer.countDocuments(volunteerFilter),
    InternshipApplication.countDocuments(internshipFilter),
    PartnershipProposal.countDocuments(partnershipFilter),
    Contribution.countDocuments(contributionFilter),
  ]);

  const counts = {
    contacts,
    volunteers,
    internships,
    partnerships,
    contributions,
  };

  if (!apply) {
    return { mode: "dry-run", cutoff, retentionMonths, counts, deleted: null };
  }

  // Delete internships and their Cloudinary resumes (including legacy public uploads)
  const oldInternships = await InternshipApplication.find(internshipFilter)
    .select("_id resume resumePublicId")
    .lean();
  for (const doc of oldInternships) {
    await destroyResumeIfAny(doc);
  }

  const [contactDel, volunteerDel, internshipDel, partnershipDel, contributionDel] =
    await Promise.all([
      Contact.deleteMany(contactFilter),
      Volunteer.deleteMany(volunteerFilter),
      InternshipApplication.deleteMany(internshipFilter),
      PartnershipProposal.deleteMany(partnershipFilter),
      Contribution.deleteMany(contributionFilter),
    ]);

  return {
    mode: "apply",
    cutoff,
    retentionMonths,
    counts,
    deleted: {
      contacts: contactDel.deletedCount || 0,
      volunteers: volunteerDel.deletedCount || 0,
      internships: internshipDel.deletedCount || 0,
      partnerships: partnershipDel.deletedCount || 0,
      contributions: contributionDel.deletedCount || 0,
    },
  };
}

async function main() {
  dotenv.config();
  const apply = process.argv.includes("--apply");

  if (!process.env.MONGODB_URI) {
    console.error("FATAL: MONGODB_URI is required");
    process.exit(1);
  }

  if (
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  ) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    family: 4,
    serverSelectionTimeoutMS: 10000,
  });

  try {
    const result = await runRetention({ apply });
    console.log(
      `[retention:${result.mode}] cutoff=${result.cutoff.toISOString()} counts=${JSON.stringify(result.counts)}`
    );
    if (result.deleted) {
      console.log(`[retention:apply] deleted=${JSON.stringify(result.deleted)}`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error("Retention script failed:", err);
    process.exit(1);
  });
}

module.exports = { runRetention, computeCutoffDate };
