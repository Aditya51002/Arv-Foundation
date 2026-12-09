const { cloudinary } = require("../middleware/uploadMiddleware");

function derivePublicIdFromUrl(url, resourceType = "image") {
  if (!url || typeof url !== "string") return null;
  try {
    if (resourceType === "raw") {
      const rawMatch = url.match(/\/(?:upload|authenticated)\/(?:v\d+\/)?(.+)$/i);
      return rawMatch ? rawMatch[1] : null;
    }
    const match = url.match(/\/(?:upload|authenticated)\/(?:v\d+\/)?(.+?)(?:\.[a-z0-9]+)?$/i);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

async function destroyCloudinaryAsset(
  publicId,
  fallbackUrl,
  resourceType = "image",
  deliveryType = null
) {
  const targetId = publicId || derivePublicIdFromUrl(fallbackUrl, resourceType);
  if (!targetId) return;
  try {
    const resolvedType =
      deliveryType ||
      (typeof fallbackUrl === "string" && fallbackUrl.includes("/authenticated/")
        ? "authenticated"
        : null);

    const options = {};
    if (resourceType && resourceType !== "image") {
      options.resource_type = resourceType;
    }
    if (resolvedType && resolvedType !== "upload") {
      options.type = resolvedType;
    }

    if (Object.keys(options).length > 0) {
      await cloudinary.uploader.destroy(targetId, options);
    } else {
      await cloudinary.uploader.destroy(targetId);
    }
  } catch (err) {
    console.error(`Failed to destroy Cloudinary asset (${targetId}):`, err.message);
  }
}

module.exports = {
  derivePublicIdFromUrl,
  destroyCloudinaryAsset,
};
