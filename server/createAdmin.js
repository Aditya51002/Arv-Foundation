const mongoose = require("mongoose");
const dotenv = require("dotenv");
const Admin = require("./models/Admin");

dotenv.config();

async function updateAdmin() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    console.log("Connected to:", mongoose.connection.name);

    let admin = await Admin.findOne({ username: "admin" });

    if (!admin) {
      admin = new Admin({
        username: "admin",
        email: "arvcreation@gmail.com",
        password: "Admin@123",
      });
    } else {
      admin.email = "arvcreation@gmail.com";
      admin.password = "Admin@123"; // will be hashed automatically
    }

    await admin.save();

    console.log("✅ Admin created/updated successfully!");
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

updateAdmin();