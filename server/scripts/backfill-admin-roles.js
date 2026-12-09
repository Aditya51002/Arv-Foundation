const dotenv = require("dotenv");
const mongoose = require("mongoose");
const Admin = require("../models/Admin");

dotenv.config();

async function backfillAdminRoles() {
  if (!process.env.MONGODB_URI) {
    console.error("FATAL: MONGODB_URI is required");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    family: 4,
    serverSelectionTimeoutMS: 10000,
  });

  try {
    const result = await Admin.updateMany({}, { $set: { role: "owner" } });
    console.log(
      `Backfill complete: matched=${result.matchedCount}, modified=${result.modifiedCount}`
    );
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  backfillAdminRoles()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Backfill failed:", err);
      process.exit(1);
    });
}

module.exports = { backfillAdminRoles };
