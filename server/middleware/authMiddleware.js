const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/User");

const protectUser = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    if (!decoded.user || !decoded.user.id || decoded.role === "admin") {
      return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }

    const user = await User.findById(decoded.user.id)
      .select("tokenVersion")
      .lean();

    if (!user || (user.tokenVersion ?? 0) !== (decoded.tokenVersion ?? 0)) {
      return res.status(401).json({ success: false, message: "Invalid or revoked token" });
    }

    req.user = { id: decoded.user.id };
    next();
  } catch (_err) {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

module.exports = protectUser;
