const AuditLog = require("../models/AuditLog");

async function logAudit({ adminId, action, targetType, targetId = null, meta = null }) {
  if (!adminId || !action || !targetType) return null;
  try {
    return await AuditLog.create({
      adminId,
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
