const jwt = require("jsonwebtoken");
const env = require("../config/env");
const Admin = require("../models/Admin");

const protectAdmin = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, env.adminJwtSecret);

    if (decoded.role !== "admin" || !decoded.id) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const admin = await Admin.findById(decoded.id)
      .select("tokenVersion role")
      .lean();

    const tokenVer = typeof decoded.tokenVersion === "number" ? decoded.tokenVersion : 0;
    if (!admin || (admin.tokenVersion ?? 0) !== tokenVer) {
      return res.status(401).json({ success: false, message: "Invalid or revoked token" });
    }

    req.adminId = String(decoded.id);
    req.adminRole = admin.role || "editor";
    next();
  } catch (_err) {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

module.exports = protectAdmin;
