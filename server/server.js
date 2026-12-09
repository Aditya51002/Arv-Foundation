const env = require("./config/env");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dns = require("dns");
const helmet = require("helmet");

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

// Health check
app.get("/healthz", (_req, res) => {
  if (mongoose.connection.readyState === 1) {
    return res.status(200).json({ status: "ok", db: "connected" });
  }
  return res.status(503).json({ status: "error", db: "disconnected" });
});

// Global Rate Limiting for all APIs
const { apiLimiter } = require("./middleware/rateLimiter");
app.use("/api", apiLimiter);

// Routes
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
app.use("/api/sections", require("./routes/sectionRoutes"));
// Admin contributions API route
app.use("/api/admin/contributions", require("./routes/adminContributions"));
app.use("/api/contributions", require("./routes/contribution.routes"));
// Admin contacts, volunteers, subscribers API routes
app.use("/api/admin/contacts", require("./routes/adminContacts"));
app.use("/api/admin/volunteers", require("./routes/adminVolunteers"));
app.use("/api/admin/subscribers", require("./routes/adminSubscribers"));
// Admin content management API route
app.use("/api/admin/content", require("./routes/adminContent"));
app.use("/api/content", require("./routes/publicContent"));
app.use("/api/newsletter", require("./routes/newsletter"));
app.use("/uploads", express.static("uploads"));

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

// MongoDB Connection
if (env.mongodbDnsServers.length > 0) {
  dns.setServers(env.mongodbDnsServers);
  console.log("Using custom DNS servers for MongoDB:", env.mongodbDnsServers.join(", "));
}

async function connectToMongo() {
  const baseOptions = {
    family: 4,
    serverSelectionTimeoutMS: 10000,
  };

  try {
    await mongoose.connect(env.mongodbUri, baseOptions);
    console.log("MongoDB Connected");
  } catch (err) {
    const isSrvLookupError =
      typeof err.message === "string" && err.message.includes("querySrv");

    if (isSrvLookupError && env.mongodbUriFallback) {
      console.warn(
        "Primary MongoDB URI failed with SRV lookup error. Retrying with MONGODB_URI_FALLBACK..."
      );

      try {
        await mongoose.connect(env.mongodbUriFallback, baseOptions);
        console.log("MongoDB Connected via fallback URI");
        return;
      } catch (fallbackErr) {
        console.error("MongoDB Fallback Connection Error:", fallbackErr.message);
      }
    }

    console.error("MongoDB Connection Error:", err.message);
    process.exit(1);
  }
}

const { seedContentIfEmpty } = require("./seed/defaultContent");

connectToMongo().then(async () => {
  await seedContentIfEmpty();
  app.listen(env.port, () => console.log(`Server running on port ${env.port}`));
});




