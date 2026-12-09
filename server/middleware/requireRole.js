module.exports = function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.adminRole || !allowedRoles.includes(req.adminRole)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: owner role required",
      });
    }
    next();
  };
};
