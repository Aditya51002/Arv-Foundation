const fs = require("node:fs");
const path = require("node:path");

function loadExamplePlaceholders() {
  const placeholders = new Map();
  const examplePath = path.resolve(__dirname, "../.env.example");
  if (!fs.existsSync(examplePath)) return placeholders;

  const lines = fs.readFileSync(examplePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (key && val) {
      placeholders.set(key, val);
    }
  }
  return placeholders;
}

const SECRET_KEYS = [
  "MONGODB_URI",
  "JWT_SECRET",
  "ADMIN_JWT_SECRET",
  "UNSUBSCRIBE_SECRET",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "EMAIL_USER",
  "EMAIL_PASS",
  "ADMIN_EMAIL",
];

function checkProdEnv(envObj = process.env) {
  const errors = [];
  const placeholders = loadExamplePlaceholders();

  for (const key of SECRET_KEYS) {
    const val = (envObj[key] || "").trim();
    const exampleVal = placeholders.get(key);
    if (exampleVal && val === exampleVal) {
      errors.push(`${key} still matches the .env.example placeholder value`);
    }
  }

  if (envObj.JWT_SECRET && envObj.ADMIN_JWT_SECRET && envObj.JWT_SECRET === envObj.ADMIN_JWT_SECRET) {
    errors.push("ADMIN_JWT_SECRET must differ from JWT_SECRET");
  }

  const frontendUrls = (envObj.FRONTEND_URLS || "").toLowerCase();
  if (frontendUrls.includes("localhost") || frontendUrls.includes("127.0.0.1")) {
    errors.push("FRONTEND_URLS must not contain localhost or 127.0.0.1 in production");
  }

  const publicSiteUrl = (envObj.PUBLIC_SITE_URL || "").trim().toLowerCase();
  if (!publicSiteUrl) {
    errors.push("PUBLIC_SITE_URL must be set in production");
  } else if (publicSiteUrl.includes("localhost") || publicSiteUrl.includes("127.0.0.1")) {
    errors.push("PUBLIC_SITE_URL must not contain localhost or 127.0.0.1 in production");
  }

  const folder = (envObj.CLOUDINARY_FOLDER || "arv-test").trim().toLowerCase();
  if (!folder || folder.includes("test")) {
    errors.push(`CLOUDINARY_FOLDER ("${envObj.CLOUDINARY_FOLDER || "arv-test"}") must not be empty or contain "test" in production`);
  }

  return { ok: errors.length === 0, errors };
}

if (require.main === module) {
  if (process.env.NODE_ENV === "production") {
    const result = checkProdEnv(process.env);
    if (!result.ok) {
      console.error("FATAL: Production environment check failed:");
      for (const err of result.errors) {
        console.error(` - ${err}`);
      }
      process.exit(1);
    }
    console.log("Production environment check passed.");
  }
}

module.exports = { checkProdEnv };
