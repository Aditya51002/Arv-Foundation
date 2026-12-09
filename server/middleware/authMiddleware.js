const jwt = require("jsonwebtoken");
const env = require("../config/env");

const protectUser = (req, res, next) => {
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
    req.user = { id: decoded.user.id };
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

module.exports = protectUser;
