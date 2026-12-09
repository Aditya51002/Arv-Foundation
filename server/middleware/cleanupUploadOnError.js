const { validationResult } = require("express-validator");
const { destroyCloudinaryAsset } = require("../utils/cloudinaryHelper");

async function cleanupUploadedFiles(req, resourceType = "image") {
  const files = [];
  if (req.file) files.push(req.file);
  if (Array.isArray(req.files)) {
    files.push(...req.files);
  } else if (req.files && typeof req.files === "object") {
    Object.values(req.files).forEach((arr) => {
      if (Array.isArray(arr)) files.push(...arr);
    });
  }
  await Promise.all(
    files.map((file) =>
      destroyCloudinaryAsset(file.filename, file.path, resourceType)
    )
  );
}

function validateWithUploadCleanup(resourceType = "image") {
  return async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      await cleanupUploadedFiles(req, resourceType);
      return res.status(400).json({
        success: false,
        message: errors.array().map((e) => e.msg).join(", "),
        error: "Validation failed",
      });
    }
    next();
  };
}

function cleanupOnError(resourceType = "image") {
  return async (err, req, _res, next) => {
    await cleanupUploadedFiles(req, resourceType);
    next(err);
  };
}

module.exports = {
  cleanupUploadedFiles,
  validateWithUploadCleanup,
  cleanupOnError,
};
