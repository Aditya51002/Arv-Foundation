const { cloudinary } = require("../middleware/uploadMiddleware");

function derivePublicIdFromUrl(url) {
  if (!url || typeof url !== "string") return null;
  try {
    const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-z0-9]+)?$/i);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

async function destroyCloudinaryAsset(publicId, fallbackUrl) {
  const targetId = publicId || derivePublicIdFromUrl(fallbackUrl);
  if (!targetId) return;
  try {
    await cloudinary.uploader.destroy(targetId);
  } catch (err) {
    console.error(`Failed to destroy Cloudinary asset (${targetId}):`, err.message);
  }
}

module.exports = {
  derivePublicIdFromUrl,
  destroyCloudinaryAsset,
};
