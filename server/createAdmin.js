const mongoose = require("mongoose");
const dotenv = require("dotenv");
const Admin = require("./models/Admin");

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;
const ADMIN_USERNAME = process.env.ADMIN_USERNAME?.trim();
const ADMIN_EMAIL = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const ADMIN_ROLE = (process.env.ADMIN_ROLE || "editor").trim().toLowerCase();

if (!MONGODB_URI || !ADMIN_USERNAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error(
    "Missing required environment variables: MONGODB_URI, ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD"
  );
  process.exit(1);
}

if (ADMIN_PASSWORD.length < 12) {
  console.error("ADMIN_PASSWORD must be at least 12 characters long.");
  process.exit(1);
}

if (!["owner", "editor"].includes(ADMIN_ROLE)) {
  console.error("ADMIN_ROLE must be 'owner' or 'editor'.");
  process.exit(1);
}

async function updateAdmin() {
  try {
    await mongoose.connect(MONGODB_URI);

    console.log("Connected to:", mongoose.connection.name);

    let admin = await Admin.findOne({
      $or: [{ email: ADMIN_EMAIL }, { username: ADMIN_USERNAME }],
    });

    if (!admin) {
      admin = new Admin({
        username: ADMIN_USERNAME,
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        role: ADMIN_ROLE,
      });
    } else {
      admin.username = ADMIN_USERNAME;
      admin.email = ADMIN_EMAIL;
      admin.password = ADMIN_PASSWORD; // will be hashed automatically
      admin.role = ADMIN_ROLE;
    }

    await admin.save();

    console.log(`Admin created/updated successfully (role: ${admin.role})!`);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

updateAdmin();
