const env = require("./config/env");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const Sentry = require("@sentry/node");
const { version: appVersion } = require("./package.json");

if (env.sentryDsn) {
  Sentry.init({
    dsn: env.sentryDsn,
    sendDefaultPii: false,
    beforeSend(event) {
      if (event.request) {
        delete event.request.data;
        if (event.request.headers) {
          delete event.request.headers.authorization;
          delete event.request.headers.Authorization;
        }
      }
      return event;
    },
  });
}

const app = express();

// Trust reverse proxy (Render) so rate limiters key off real client IP
app.set("trust proxy", 1);

const allowedOrigins = new Set(env.frontendUrls);

// Middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ limit: "2mb", extended: true }));
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      const err = new Error("Not allowed by CORS");
      err.status = 403;
      return callback(err);
    },
    credentials: true,
  })
);

// Health check (unthrottled)
app.get("/healthz", (_req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  const payload = {
    status: isConnected ? "ok" : "error",
    db: isConnected ? "connected" : "disconnected",
    uptime: Math.floor(process.uptime()),
    version: appVersion,
  };
  return res.status(isConnected ? 200 : 503).json(payload);
});

// Routes (rate limiters are applied per route rather than globally on /api)
app.use("/api/admin", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use("/api/admin/images", require("./routes/adminImageRoutes"));
app.use("/api/images", require("./routes/imageRoutes"));

// Drive Routes
app.use("/api/admin/drives", require("./routes/adminDrives"));
app.use("/api/drives", require("./routes/drivesPublic"));

// Other Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/contact", require("./routes/contact.routes"));
app.use("/api/admin", require("./routes/adminAuth"));
app.use("/api/volunteer", require("./routes/volunteer"));
app.use("/api/internship", require("./routes/internship"));
// Certificate Routes
app.use("/api/certificates", require("./routes/certificateRoutes"));
app.use("/api/admin/certificates", require("./routes/adminCertificates"));
// Admin internship applications API route
app.use("/api/admin/internships", require("./routes/adminInternships"));
// Admin partnership proposals API route
app.use("/api/admin/partnerships", require("./routes/adminPartnerships"));
app.use("/api/partnerships", require("./routes/partnerships"));
// Admin contributions API route
app.use("/api/admin/contributions", require("./routes/adminContributions"));
app.use("/api/contributions", require("./routes/contribution.routes"));
// Admin contacts, volunteers, subscribers API routes
app.use("/api/admin/contacts", require("./routes/adminContacts"));
app.use("/api/admin/volunteers", require("./routes/adminVolunteers"));
app.use("/api/admin/subscribers", require("./routes/adminSubscribers"));
// Admin content & audit log API routes
app.use("/api/admin/content", require("./routes/adminContent"));
app.use("/api/admin/audit", require("./routes/adminAudit"));
app.use("/api/content", require("./routes/publicContent"));
app.use("/api/newsletter", require("./routes/newsletter"));

// Global JSON error handler
app.use((err, req, res, _next) => {
  let statusCode = err.status || err.statusCode || 500;
  let message = err.message || "Request failed";

  if (err.name === "MulterError") {
    statusCode = 400;
  } else if (err.name === "ValidationError") {
    statusCode = 400;
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid ID format";
  }

  if (statusCode >= 500) {
    console.error("API error:", err);
    if (env.sentryDsn) {
      Sentry.captureException(err);
    }
    return res.status(statusCode).json({
      success: false,
      message: "Server error",
    });
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
});

module.exports = app;
