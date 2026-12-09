const nodeCrypto = require("crypto");
const env = require("../config/env");

function signUnsubscribeEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  const encodedEmail = Buffer.from(normalized, "utf8").toString("base64url");
  const sig = nodeCrypto
    .createHmac("sha256", env.unsubscribeSecret)
    .update(normalized)
    .digest("hex");
  return `${encodedEmail}.${sig}`;
}

function verifyUnsubscribeToken(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedEmail, providedSig] = parts;
  if (!encodedEmail || !providedSig) return null;

  let email;
  try {
    email = Buffer.from(encodedEmail, "base64url").toString("utf8");
  } catch {
    return null;
  }

  if (!email) return null;

  const expectedSig = nodeCrypto
    .createHmac("sha256", env.unsubscribeSecret)
    .update(email)
    .digest("hex");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!nodeCrypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  return email;
}

module.exports = {
  signUnsubscribeEmail,
  verifyUnsubscribeToken,
};
