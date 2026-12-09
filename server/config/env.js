const dotenv = require("dotenv");

dotenv.config();

const REQUIRED_VARS = [
  "MONGODB_URI",
  "JWT_SECRET",
  "ADMIN_JWT_SECRET",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "EMAIL_USER",
  "EMAIL_PASS",
  "ADMIN_EMAIL",
  "FRONTEND_URLS",
];

const missing = REQUIRED_VARS.filter(
  (key) => !process.env[key] || !String(process.env[key]).trim()
);

if (missing.length > 0) {
  console.error(
    `FATAL: Missing required environment variable(s): ${missing.join(", ")}`
  );
  process.exit(1);
}

const frontendUrls = process.env.FRONTEND_URLS.split(",")
  .map((url) => url.trim())
  .filter(Boolean);

if (frontendUrls.length === 0) {
  console.error("FATAL: FRONTEND_URLS must contain at least one origin URL");
  process.exit(1);
}

const port = process.env.PORT || 5000;

module.exports = {
  port,
  apiPublicUrl: (process.env.API_PUBLIC_URL || `http://localhost:${port}`).replace(/\/+$/, ""),
  publicSiteUrl: (process.env.PUBLIC_SITE_URL || frontendUrls[0]).replace(/\/+$/, ""),
  mongodbUri: process.env.MONGODB_URI,
  mongodbUriFallback: process.env.MONGODB_URI_FALLBACK || "",
  mongodbDnsServers: process.env.MONGODB_DNS_SERVERS
    ? process.env.MONGODB_DNS_SERVERS.split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [],
  jwtSecret: process.env.JWT_SECRET,
  adminJwtSecret: process.env.ADMIN_JWT_SECRET,
  unsubscribeSecret: process.env.UNSUBSCRIBE_SECRET || process.env.JWT_SECRET,
  userJwtExpires: process.env.USER_JWT_EXPIRES || "1d",
  adminJwtExpires: process.env.ADMIN_JWT_EXPIRES || "8h",
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
    folder: (process.env.CLOUDINARY_FOLDER || "arv-test").trim(),
  },
  email: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
    adminEmail: process.env.ADMIN_EMAIL,
    brevoApiKey: (process.env.BREVO_API_KEY || "").trim(),
  },
  sentryDsn: (process.env.SENTRY_DSN || "").trim(),
  frontendUrls,
};
