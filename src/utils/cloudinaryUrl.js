/**
 * Inserts Cloudinary auto-format, auto-quality, and width-limit transforms into
 * res.cloudinary.com URLs. Leaves non-Cloudinary or unrecognized URLs unchanged.
 *
 * @param {string} url
 * @param {{ width?: number }} [options]
 * @returns {string}
 */
export function cldUrl(url, { width } = {}) {
  if (!url || typeof url !== "string") return url;

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }

  if (parsed.hostname !== "res.cloudinary.com") {
    return url;
  }

  const marker = "/upload/";
  const idx = url.indexOf(marker);
  if (idx === -1) {
    return url;
  }

  const afterUpload = url.slice(idx + marker.length);
  const firstSegment = afterUpload.split("/")[0] || "";
  if (/(^|,)(f_auto|q_auto|w_\d+|c_limit)(,|$)/.test(firstSegment)) {
    return url;
  }

  const parts = ["f_auto", "q_auto"];
  if (Number.isFinite(width) && width > 0) {
    parts.push(`w_${Math.round(width)}`);
  }
  parts.push("c_limit");

  return `${url.slice(0, idx + marker.length)}${parts.join(",")}/${afterUpload}`;
}
