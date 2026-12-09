// ==========================================================
// CONTENT CONTROLLER
// Handles content management operations (CRUD operations for page content)
// ==========================================================

const Content = require("../models/Content");
const DOMPurify = require("isomorphic-dompurify");
const asyncHandler = require("../utils/asyncHandler");
const cache = require("../utils/cache");
const { logAudit } = require("../utils/audit");
const { DEFAULT_CONTENT, seedContentIfEmpty } = require("../seed/defaultContent");

// GET /api/admin/content
const getAllContent = asyncHandler(async (_req, res) => {
  const allDocs = await Content.find({});

  const contentPayload = {};
  for (const doc of allDocs) {
    contentPayload[doc.key] = {
      value: doc.value,
      type: doc.type,
      updatedAt: doc.updatedAt,
    };
  }

  res.json({
    success: true,
    content: contentPayload,
    message: "Content retrieved successfully",
  });
});

// PUT /api/admin/content/:key
const updateContent = asyncHandler(async (req, res) => {
  const { key } = req.params;
  let { value, type = "text" } = req.body;

  if (value) {
    value = DOMPurify.sanitize(value);
  }

  if (!key || value === undefined) {
    return res.status(400).json({
      success: false,
      message: "Content key and value are required",
    });
  }

  await Content.findOneAndUpdate(
    { key },
    { value, type },
    { upsert: true, new: true }
  );
  cache.clear("content:");
  await logAudit({
    adminId: req.adminId,
    action: "content.update",
    targetType: "Content",
    targetId: key,
  });

  res.json({
    success: true,
    message: "Content updated successfully",
    data: { key, value, type },
  });
});

// PUT /api/admin/content/batch
const batchUpdateContent = asyncHandler(async (req, res) => {
  const { updates } = req.body;

  if (!Array.isArray(updates) || updates.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Updates array is required",
    });
  }

  let updatedCount = 0;
  const bulkOps = [];

  for (const update of updates) {
    if (update.contentKey && update.value !== undefined) {
      const sanitizedValue = DOMPurify.sanitize(update.value);
      bulkOps.push({
        updateOne: {
          filter: { key: update.contentKey },
          update: { $set: { value: sanitizedValue, type: update.type || "text" } },
          upsert: true,
        },
      });
      updatedCount++;
    }
  }

  if (bulkOps.length > 0) {
    await Content.bulkWrite(bulkOps);
  }
  cache.clear("content:");
  await logAudit({
    adminId: req.adminId,
    action: "content.batch_update",
    targetType: "Content",
    meta: { updatedCount },
  });

  res.json({
    success: true,
    message: `${updatedCount} content items updated successfully`,
    updatedCount,
  });
});

// POST /api/admin/content/reset[/:page]
const resetContent = asyncHandler(async (req, res) => {
  const { page } = req.params;

  if (page) {
    const pagePrefix = `${page}:`;
    let resetCount = 0;
    const bulkOps = [];

    for (const [key, defaultValue] of Object.entries(DEFAULT_CONTENT)) {
      if (key.startsWith(pagePrefix)) {
        bulkOps.push({
          updateOne: {
            filter: { key },
            update: { $set: { value: defaultValue.value, type: defaultValue.type } },
            upsert: true,
          },
        });
        resetCount++;
      }
    }

    if (bulkOps.length > 0) {
      await Content.bulkWrite(bulkOps, { ordered: false });
    }
    cache.clear("content:");
    await logAudit({
      adminId: req.adminId,
      action: "content.reset",
      targetType: "Content",
      targetId: page,
      meta: { resetCount },
    });

    res.json({
      success: true,
      message: `${resetCount} content items reset for page: ${page}`,
      resetCount,
    });
  } else {
    const entries = Object.entries(DEFAULT_CONTENT);
    const bulkOps = entries.map(([key, defaultValue]) => ({
      updateOne: {
        filter: { key },
        update: { $set: { value: defaultValue.value, type: defaultValue.type } },
        upsert: true,
      },
    }));

    if (bulkOps.length > 0) {
      await Content.bulkWrite(bulkOps, { ordered: false });
    }
    cache.clear("content:");
    await logAudit({
      adminId: req.adminId,
      action: "content.reset",
      targetType: "Content",
      targetId: "all",
      meta: { resetCount: entries.length },
    });

    res.json({
      success: true,
      message: "All content reset to defaults",
      resetCount: entries.length,
    });
  }
});

module.exports = {
  getAllContent,
  updateContent,
  batchUpdateContent,
  resetContent,
};
