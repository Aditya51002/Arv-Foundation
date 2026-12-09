/**
 * Resizes an image file in the browser using Canvas so its longest edge does not
 * exceed maxDimension, and re-encodes as WebP/JPEG to minimize upload size.
 *
 * @param {File} file
 * @param {{ maxDimension?: number, quality?: number }} [options]
 * @returns {Promise<File>}
 */
export async function resizeImageFile(
  file,
  { maxDimension = 2000, quality = 0.85 } = {}
) {
  if (!file || typeof file.type !== "string" || !file.type.startsWith("image/")) {
    return file;
  }

  // Keep vector/animated formats untouched
  if (file.type === "image/svg+xml" || file.type === "image/gif") {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = objectUrl;
    });

    const origW = img.naturalWidth;
    const origH = img.naturalHeight;
    if (!origW || !origH) return file;

    const longEdge = Math.max(origW, origH);
    const scale = longEdge > maxDimension ? maxDimension / longEdge : 1;
    const targetW = Math.round(origW * scale);
    const targetH = Math.round(origH * scale);

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outputType = file.type === "image/webp" ? "image/webp" : "image/jpeg";
    const ext = outputType === "image/webp" ? ".webp" : ".jpg";

    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, outputType, quality)
    );
    if (!blob) return file;

    const baseName = (file.name || "upload").replace(/\.[^/.]+$/, "");
    return new File([blob], `${baseName}${ext}`, {
      type: outputType,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
