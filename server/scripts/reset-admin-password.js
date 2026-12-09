const path = require("node:path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const AuditLog = require("../models/AuditLog");
const { isStrongPassword, PASSWORD_POLICY_MESSAGE } = require("../middleware/validate");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

function parseEmailArg(argv) {
  for (let i = 2; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--password" || arg.startsWith("--password=")) {
      console.error("ERROR: Never pass passwords via CLI arguments. Use the NEW_ADMIN_PASSWORD environment variable.");
      process.exit(1);
    }
    if (arg === "--email" && i + 1 < argv.length) {
      return argv[i + 1];
    }
    if (arg.startsWith("--email=")) {
      return arg.slice("--email=".length);
    }
  }
  return "";
}

async function run() {
  const rawEmail = parseEmailArg(process.argv);
  const email = String(rawEmail || "").trim().toLowerCase();
  if (!email || !email.includes("@")) {
    console.error("Usage: node scripts/reset-admin-password.js --email <admin email>");
    process.exit(1);
  }

  const newPassword = process.env.NEW_ADMIN_PASSWORD || "";
  if (!isStrongPassword(newPassword)) {
    console.error(`Invalid NEW_ADMIN_PASSWORD: ${PASSWORD_POLICY_MESSAGE}`);
    process.exit(1);
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error("Missing required environment variable: MONGODB_URI");
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);

    const admin = await Admin.findOne({ email }).select("+password");
    if (!admin) {
      console.error(`Admin account not found for email: ${email}`);
      await mongoose.disconnect();
      process.exit(1);
    }

    admin.password = newPassword;
    admin.resetTokenHash = null;
    admin.resetTokenExpires = null;
    admin.passwordChangedAt = new Date();
    admin.tokenVersion = (admin.tokenVersion ?? 0) + 1;
    await admin.save();

    await AuditLog.create({
      adminId: null,
      action: "admin.password_reset_cli",
      targetType: "Admin",
      targetId: String(admin._id),
      meta: { via: "cli" },
    });

    console.log(`Password updated for ${admin.email}`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("Password reset failed:", err.message);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
}

run();
