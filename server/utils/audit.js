const AuditLog = require("../models/AuditLog");

async function logAudit({ adminId = null, action, targetType, targetId = null, meta = null }) {
  if (!action || !targetType) return null;
  try {
    return await AuditLog.create({
      adminId: adminId || null,
      action,
      targetType,
      targetId: targetId ? String(targetId) : null,
      meta,
    });
  } catch (err) {
    console.error("Failed to record audit log:", err.message);
    return null;
  }
}

module.exports = { logAudit };
