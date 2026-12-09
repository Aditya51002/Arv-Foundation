/* E2E test server: launches Express API backed by MongoMemoryServer with mocked mailer and Cloudinary. */
const Module = require("node:module");

// Set deterministic test environment variables before loading env/app
process.env.NODE_ENV = "test";
process.env.PORT = process.env.E2E_PORT || "5055";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/e2e_placeholder";
process.env.JWT_SECRET = "e2e-user-secret-0123456789";
process.env.ADMIN_JWT_SECRET = "e2e-admin-secret-9876543210";
process.env.UNSUBSCRIBE_SECRET = "e2e-unsub-secret-abcdef1234";
process.env.CLOUDINARY_CLOUD_NAME = "e2e-cloud";
process.env.CLOUDINARY_API_KEY = "123456";
process.env.CLOUDINARY_API_SECRET = "e2e-secret";
process.env.EMAIL_USER = "e2e@test.org";
process.env.EMAIL_PASS = "e2e-pass";
process.env.ADMIN_EMAIL = "e2e-admin@test.org";
process.env.FRONTEND_URLS = "http://127.0.0.1:4173,http://localhost:4173";
process.env.PUBLIC_SITE_URL = "http://127.0.0.1:4173";
process.env.API_PUBLIC_URL = `http://127.0.0.1:${process.env.PORT}`;

const sentEmails = [];
let uploadCounter = 0;
const originalLoad = Module._load;
Module._load = function patchedLoad(request, parent, isMain) {
  if (request === "nodemailer") {
    return {
      createTransport: () => ({
        sendMail: async (mailOptions) => {
          sentEmails.push({
            to: mailOptions?.to,
            subject: mailOptions?.subject,
            html: mailOptions?.html,
          });
          return { messageId: "e2e-mock-msg" };
        },
        verify: async () => true,
      }),
    };
  }
  if (request === "cloudinary") {
    return {
      v2: {
        config: () => {},
        uploader: {
          destroy: async () => ({ result: "ok" }),
        },
        utils: {
          private_download_url: (publicId, _fmt, opts) =>
            `https://res.cloudinary.com/e2e-cloud/raw/authenticated/signed/${publicId}?expires_at=${opts?.expires_at || 0}`,
        },
      },
    };
  }
  if (request === "multer-storage-cloudinary") {
    class MockCloudinaryStorage {
      constructor(opts) {
        this.params = opts?.params || {};
      }
      _handleFile(_req, file, cb) {
        let size = 0;
        file.stream.on("data", (chunk) => {
          size += chunk.length;
        });
        file.stream.on("error", (err) => cb(err));
        file.stream.on("end", () => {
          uploadCounter += 1;
          const folder = this.params.folder || "arv-test/images";
          const resType = this.params.resource_type || "image";
          const deliveryType = this.params.type || "upload";
          const publicId = `${folder}/e2e-file-${uploadCounter}`;
          cb(null, {
            path: `https://res.cloudinary.com/e2e-cloud/${resType}/${deliveryType}/v1/${publicId}.png`,
            filename: publicId,
            size,
          });
        });
      }
      _removeFile(_req, _file, cb) {
        cb(null);
      }
    }
    return { CloudinaryStorage: MockCloudinaryStorage };
  }
  return originalLoad.call(this, request, parent, isMain);
};

const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../app");
const Admin = require("../models/Admin");
const { seedContentIfEmpty } = require("../seed/defaultContent");

// Test-only endpoint exposing captured emails to Playwright (never exists in production app.js)
app.get("/__e2e/emails", (_req, res) => {
  res.json({ items: sentEmails });
});

let mongoServer;
let httpServer;

async function start() {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri, {
    runtimeAdapters: { os: require("os") },
  });

  await seedContentIfEmpty();

  await Admin.create({
    username: "e2eowner",
    email: process.env.E2E_ADMIN_EMAIL || "e2e-admin@test.org",
    password: process.env.E2E_ADMIN_PASSWORD || "AdminStrongPass123!",
    role: "owner",
  });

  const port = Number(process.env.PORT);
  httpServer = app.listen(port, "127.0.0.1", () => {
    console.log(`E2E test server listening on http://127.0.0.1:${port}`);
  });
}

async function shutdown() {
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  await mongoose.disconnect().catch(() => {});
  if (mongoServer) {
    await mongoServer.stop().catch(() => {});
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

start().catch((err) => {
  console.error("E2E server startup failed:", err);
  process.exit(1);
});
