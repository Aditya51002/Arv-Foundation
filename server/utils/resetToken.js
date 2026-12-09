const nodeCrypto = require("node:crypto");

const RESET_TOKEN_REGEX = /^[a-f0-9]{64}$/;

/**
 * Validates that a reset token is a 64-character lowercase hex string.
 */
function isValidTokenFormat(token) {
  return typeof token === "string" && RESET_TOKEN_REGEX.test(token);
}

/**
 * Returns the lowercase hex SHA-256 digest of a token.
 */
function hashToken(token) {
  if (typeof token !== "string") {
    throw new TypeError("Token must be a string");
  }
  return nodeCrypto.createHash("sha256").update(token).digest("hex");
}

/**
 * Generates a 32-byte hex reset token, its SHA-256 hash, and an expiration Date.
 */
function createResetToken(minutes) {
  const token = nodeCrypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + minutes * 60 * 1000);
  return { token, tokenHash, expiresAt };
}

/**
 * Constant-time equality comparison for equal-length strings/hashes.
 */
function safeCompareHashes(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return nodeCrypto.timingSafeEqual(bufA, bufB);
}

module.exports = {
  RESET_TOKEN_REGEX,
  isValidTokenFormat,
  hashToken,
  createResetToken,
  safeCompareHashes,
};
