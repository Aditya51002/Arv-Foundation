const { cloudinary } = require("../middleware/uploadMiddleware");

function derivePublicIdFromUrl(url, resourceType = "image") {
  if (!url || typeof url !== "string") return null;
  try {
    if (resourceType === "raw") {
      const rawMatch = url.match(/\/upload\/(?:v\d+\/)?(.+)$/i);
      return rawMatch ? rawMatch[1] : null;
    }
    const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-z0-9]+)?$/i);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

async function destroyCloudinaryAsset(publicId, fallbackUrl, resourceType = "image") {
  const targetId = publicId || derivePublicIdFromUrl(fallbackUrl, resourceType);
  if (!targetId) return;
  try {
    if (resourceType && resourceType !== "image") {
      await cloudinary.uploader.destroy(targetId, { resource_type: resourceType });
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
