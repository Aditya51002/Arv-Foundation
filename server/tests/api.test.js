const mockSendMail = jest.fn().mockResolvedValue({ messageId: "mock-msg-id" });
const mockCloudinaryDestroy = jest.fn().mockResolvedValue({ result: "ok" });
const mockPrivateDownloadUrl = jest.fn((publicId, _fmt, opts) =>
  `https://res.cloudinary.com/test-cloud/raw/authenticated/signed/${publicId}?expires_at=${opts?.expires_at || 0}`
);
let mockUploadCounter = 0;

jest.mock("isomorphic-dompurify", () => ({
  sanitize: jest.fn((v) => String(v ?? "")),
}));

jest.mock("nodemailer", () => ({
  createTransport: jest.fn(() => ({
    sendMail: mockSendMail,
  })),
}));

jest.mock("cloudinary", () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      destroy: mockCloudinaryDestroy,
    },
    utils: {
      private_download_url: mockPrivateDownloadUrl,
    },
  },
}));

jest.mock("multer-storage-cloudinary", () => {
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
        mockUploadCounter += 1;
        const folder = this.params.folder || "arv_images";
        const resourceType = this.params.resource_type || "image";
        const deliveryType = this.params.type || "upload";
        const publicId = `${folder}/mock-file-${mockUploadCounter}`;
        cb(null, {
          path: `https://res.cloudinary.com/test-cloud/${resourceType}/${deliveryType}/v1/${publicId}.png`,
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
});

const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../app");
const Admin = require("../models/Admin");
const User = require("../models/User");
const CertificateRequest = require("../models/CertificateRequest");
const Counter = require("../models/Counter");
const ImageModel = require("../models/Image");
const Contact = require("../models/Contact");
const Drive = require("../models/Drive");
const Volunteer = require("../models/Volunteer");
const Subscriber = require("../models/Subscriber");
const Content = require("../models/Content");
const InternshipApplication = require("../models/InternshipApplication");
const PartnershipProposal = require("../models/PartnershipProposal");
const Contribution = require("../models/Contribution");
const AuditLog = require("../models/AuditLog");
const cache = require("../utils/cache");
const { runRetention } = require("../scripts/retention");
const { DEFAULT_CONTENT, seedContentIfEmpty } = require("../seed/defaultContent");
const { checkProdEnv } = require("../scripts/check-prod-env");
const { signUnsubscribeEmail } = require("../utils/unsubscribeToken");
const { sendNewsletterEmail } = require("../services/mailer");
const { uploadImage } = require("../middleware/uploadMiddleware");

const flushAsyncMail = () => new Promise((resolve) => setImmediate(resolve));

const waitForEmailStatus = async (Model, query, expectedStatus) => {
  const deadline = Date.now() + 1500;
  while (Date.now() < deadline) {
    const doc = await Model.findOne(query).sort({ createdAt: -1 }).lean();
    if (doc && doc.emailStatus === expectedStatus) return doc;
    await new Promise((r) => setTimeout(r, 15));
  }
  return Model.findOne(query).sort({ createdAt: -1 }).lean();
};

let mongoServer;
let adminToken;
let userToken;
let testUser;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri, {
    runtimeAdapters: { os: require("os") },
  });

  const admin = new Admin({
    username: "testadmin",
    email: "admin@test.org",
    password: "StrongPassword123!",
    role: "owner",
  });
  await admin.save();

  testUser = new User({
    username: "Test User",
    email: "user@test.org",
    phone: "9876543210",
    password: "UserPass123!",
  });
  await testUser.save();

  const adminLoginRes = await request(app)
    .post("/api/admin/login")
    .send({ email: "admin@test.org", password: "StrongPassword123!" });
  adminToken = adminLoginRes.body.token;

  const userLoginRes = await request(app)
    .post("/api/auth/login")
    .send({ email: "user@test.org", password: "UserPass123!" });
  userToken = userLoginRes.body.token;
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(() => {
  mockSendMail.mockClear();
  mockCloudinaryDestroy.mockClear();
});

describe("Health & CORS", () => {
  it("GET /healthz returns 200 with uptime and version when Mongo is connected", async () => {
    const res = await request(app).get("/healthz");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: "ok",
      db: "connected",
      version: expect.any(String),
    });
    expect(typeof res.body.uptime).toBe("number");
  });

  it("blocks disallowed CORS origins with 403 JSON", async () => {
    const res = await request(app)
      .get("/api/drives/public")
      .set("Origin", "https://evil.example.com");
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });
});

describe("Auth & Token Separation", () => {
  it("admin login succeeds with valid credentials", async () => {
    const res = await request(app)
      .post("/api/admin/login")
      .send({ email: "admin@test.org", password: "StrongPassword123!" });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.admin.email).toBe("admin@test.org");
  });

  it("admin login rejects bad password with 400", async () => {
    const res = await request(app)
      .post("/api/admin/login")
      .send({ email: "admin@test.org", password: "WrongPassword" });
    expect(res.status).toBe(400);
  });

  it("admin login rejects missing fields with 400", async () => {
    const res = await request(app).post("/api/admin/login").send({});
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("rejects user token on admin routes", async () => {
    const res = await request(app)
      .get("/api/admin/certificates")
      .set("Authorization", `Bearer ${userToken}`);
    expect(res.status).toBe(401);
  });

  it("rejects admin token on user routes", async () => {
    const resMe = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(resMe.status).toBe(401);

    const resCerts = await request(app)
      .get("/api/certificates/my-requests")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(resCerts.status).toBe(401);
  });

  it("GET /api/auth/me returns current user without HTML-escaped fields", async () => {
    const signupRes = await request(app).post("/api/auth/signup").send({
      username: "O'Connor & Co",
      email: "oconnor@test.org",
      phone: "+91 99999 00000",
      password: "Password123",
      consent: true,
    });
    expect(signupRes.status).toBe(201);

    const meRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${signupRes.body.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body).toMatchObject({
      username: "O'Connor & Co",
      email: "oconnor@test.org",
      phone: "+91 99999 00000",
    });
  });

  it("supports legacy user tokens without tokenVersion until tokenVersion is incremented", async () => {
    const jwtLib = require("jsonwebtoken");
    const env = require("../config/env");
    const tempUser = await User.create({
      username: "Legacy Token User",
      email: "legacy-token@test.org",
      phone: "+91 90000 00001",
      password: "Password123",
    });

    const legacyToken = jwtLib.sign({ user: { id: tempUser._id.toString() } }, env.jwtSecret, {
      expiresIn: "1h",
    });

    const okRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${legacyToken}`);
    expect(okRes.status).toBe(200);
    expect(okRes.body.email).toBe("legacy-token@test.org");

    await User.updateOne({ _id: tempUser._id }, { $inc: { tokenVersion: 1 } });

    const revokedRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${legacyToken}`);
    expect(revokedRes.status).toBe(401);
    expect(revokedRes.body.message).toBe("Invalid or revoked token");

    await User.deleteOne({ _id: tempUser._id });
  });
});

describe("Public Forms, Validation & Mailer HTML Escaping", () => {
  const xssName = `<script>alert("xss")</script>`;

  it("Contact form: valid, invalid->400, HTML escaped in mailer", async () => {
    const bad = await request(app).post("/api/contact").send({ email: "not-an-email" });
    expect(bad.status).toBe(400);

    const ok = await request(app).post("/api/contact").send({
      name: xssName,
      email: "contact@test.org",
      phone: "1234567890",
      message: "Hello",
      consent: true,
    });
    expect(ok.status).toBe(201);
    await flushAsyncMail();
    expect(mockSendMail).toHaveBeenCalledTimes(1);
    const html = mockSendMail.mock.calls[0][0].html;
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("Volunteer form: valid without optional message, invalid->400, HTML escaped in mailer", async () => {
    const bad = await request(app).post("/api/volunteer").send({ name: "" });
    expect(bad.status).toBe(400);

    const ok = await request(app).post("/api/volunteer").send({
      name: xssName,
      email: "vol@test.org",
      consent: true,
    });
    expect(ok.status).toBe(201);
    await flushAsyncMail();
    expect(mockSendMail).toHaveBeenCalledTimes(2);
    for (const [mail] of mockSendMail.mock.calls) {
      expect(mail.html).not.toContain("<script>");
      expect(mail.html).toContain("&lt;script&gt;");
      expect(mail.html).not.toContain("undefined");
    }
  });

  it("Contributions form: valid, invalid->400, HTML escaped in mailer", async () => {
    const bad = await request(app).post("/api/contributions").send({
      name: "Donor",
      email: "donor@test.org",
      phone: "1234567890",
      message: "Help",
      types: [],
    });
    expect(bad.status).toBe(400);

    const ok = await request(app).post("/api/contributions").send({
      name: xssName,
      email: "donor@test.org",
      phone: "1234567890",
      message: "Want to donate food",
      types: ["donate-food"],
      consent: true,
    });
    expect(ok.status).toBe(201);
    await flushAsyncMail();
    expect(mockSendMail).toHaveBeenCalledTimes(2);
    for (const [mail] of mockSendMail.mock.calls) {
      expect(mail.html).not.toContain("<script>");
      expect(mail.html).toContain("&lt;script&gt;");
    }
  });

  it("Partnerships form: valid, invalid->400, HTML escaped in mailer", async () => {
    const bad = await request(app).post("/api/partnerships").send({});
    expect(bad.status).toBe(400);

    const ok = await request(app).post("/api/partnerships").send({
      organizationName: xssName,
      contactName: "Lead",
      email: "partner@test.org",
      phone: "1234567890",
      location: "Prayagraj",
      partnershipTypes: ["Food Distribution Partner"],
      offerDetails: "Offering meals",
      consent: true,
    });
    expect(ok.status).toBe(201);
    await flushAsyncMail();
    expect(mockSendMail).toHaveBeenCalledTimes(1);
    const mail = mockSendMail.mock.calls[0][0];
    expect(mail.to).toBe(process.env.ADMIN_EMAIL);
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
  });

  it("Internship form: valid (no null resume link), invalid->400, HTML escaped in mailer", async () => {
    const bad = await request(app).post("/api/internship/apply").field("fullName", "Only Name");
    expect(bad.status).toBe(400);

    const ok = await request(app)
      .post("/api/internship/apply")
      .field("fullName", xssName)
      .field("email", "intern@test.org")
      .field("phone", "1234567890")
      .field("cityState", "Prayagraj")
      .field("college", "Test University")
      .field("fieldOfStudy", "CS")
      .field("areasOfInterest", JSON.stringify(["Education"]))
      .field("consent", "true");

    expect(ok.status).toBe(201);
    await flushAsyncMail();
    expect(mockSendMail).toHaveBeenCalledTimes(2);
    for (const [mail] of mockSendMail.mock.calls) {
      expect(mail.html).not.toContain("<script>");
      expect(mail.html).toContain("&lt;script&gt;");
      expect(mail.html).not.toContain('href="null"');
    }
  });

  it("Newsletter subscribe + HMAC unsubscribe", async () => {
    const bad = await request(app).post("/api/newsletter/subscribe").send({ email: "bad" });
    expect(bad.status).toBe(400);

    const ok = await request(app)
      .post("/api/newsletter/subscribe")
      .send({ email: "sub@test.org", consent: true });
    expect(ok.status).toBe(201);

    const longTld = await request(app)
      .post("/api/newsletter/subscribe")
      .send({ email: "test@example.online", consent: true });
    expect(longTld.status).toBe(201);

    const badToken = await request(app).get("/api/newsletter/unsubscribe?token=invalid");
    expect(badToken.status).toBe(400);
    expect(badToken.headers["content-type"]).toContain("text/html");
    expect(badToken.text).toContain("Invalid link");

    const token = signUnsubscribeEmail("sub@test.org");
    const unsub = await request(app).get(`/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`);
    expect(unsub.status).toBe(200);
    expect(unsub.headers["content-type"]).toContain("text/html");
    expect(unsub.text).toContain("You have been unsubscribed");

    const subDoc = await Subscriber.findOne({ email: "sub@test.org" });
    expect(subDoc.active).toBe(false);

    await sendNewsletterEmail({
      to: "sub@test.org",
      subject: "Monthly Update",
      bodyText: "Hello",
    });
    expect(mockSendMail).toHaveBeenCalledTimes(1);
    const newsletterHtml = mockSendMail.mock.calls[0][0].html;
    expect(newsletterHtml).toContain("https://api.test.example.com/api/newsletter/unsubscribe?token=");
    expect(newsletterHtml).not.toContain("localhost:5173");
  });
});

describe("Placement Regex Escaping & Image Cleanup", () => {
  it("rejects invalid placement regex prefixes and matches escaped valid prefixes", async () => {
    await ImageModel.create([
      { url: "https://example.com/1.png", filename: "arv_images/1", placement: "home:hero:1" },
      { url: "https://example.com/2.png", filename: "arv_images/2", placement: "about:main:1" },
    ]);

    const invalid = await request(app).get("/api/images/placement/.*");
    expect(invalid.status).toBe(400);

    const valid = await request(app).get("/api/images/placement/home:hero");
    expect(valid.status).toBe(200);
    expect(valid.body).toHaveLength(1);
    expect(valid.body[0].placement).toBe("home:hero:1");
  });

  it("returns 404 on deleting nonexistent image and destroys Cloudinary asset for existing image", async () => {
    expect(uploadImage.storage.params.transformation).toEqual([{ width: 2000, crop: "limit" }]);
    const missingId = new mongoose.Types.ObjectId();
    const res404 = await request(app)
      .delete(`/api/admin/images/${missingId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res404.status).toBe(404);

    const img = await ImageModel.create({
      url: "https://res.cloudinary.com/test-cloud/image/upload/v1/arv_images/del.png",
      filename: "arv_images/del",
    });
    const res200 = await request(app)
      .delete(`/api/admin/images/${img._id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res200.status).toBe(200);
    expect(mockCloudinaryDestroy).toHaveBeenCalledWith("arv_images/del");
  });
});

describe("Certificate Numbers Under 20 Parallel Approvals", () => {
  it("continues counter from highest existing ARV/YYYY/NNNN when no Counter doc exists", async () => {
    const year = new Date().getFullYear();
    await CertificateRequest.deleteMany({});
    await Counter.deleteMany({});

    await CertificateRequest.insertMany(
      [1, 2, 3].map((n) => ({
        user: testUser._id,
        userName: `Legacy ${n}`,
        email: `legacy${n}@test.org`,
        certificateType: "volunteering",
        role: "Volunteer",
        programName: "Legacy Drive",
        durationStart: new Date("2026-01-01"),
        durationEnd: new Date("2026-02-01"),
        description: "Legacy approved cert",
        status: "approved",
        certificateNumber: `ARV/${year}/${String(n).padStart(4, "0")}`,
        issuedAt: new Date(),
      }))
    );

    const pending = await CertificateRequest.create({
      user: testUser._id,
      userName: "Next Recipient",
      email: "next@test.org",
      certificateType: "volunteering",
      role: "Volunteer",
      programName: "Clean Sangam",
      durationStart: new Date("2026-01-01"),
      durationEnd: new Date("2026-02-01"),
      description: "Participated in cleanliness drive",
    });

    const res = await request(app)
      .patch(`/api/admin/certificates/${pending._id}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "approved" });

    expect(res.status).toBe(200);
    expect(res.body.certificateNumber).toBe(`ARV/${year}/0004`);
  });

  it("generates 20 unique sequential ARV/YYYY/NNNN numbers under concurrent approvals", async () => {
    await CertificateRequest.deleteMany({});
    await Counter.deleteMany({});
    const docs = await CertificateRequest.insertMany(
      Array.from({ length: 20 }, (_, i) => ({
        user: testUser._id,
        userName: `Recipient ${i}`,
        email: `rec${i}@test.org`,
        certificateType: "volunteering",
        role: "Volunteer",
        programName: "Clean Sangam",
        durationStart: new Date("2026-01-01"),
        durationEnd: new Date("2026-02-01"),
        description: "Participated in cleanliness drive",
      }))
    );

    const responses = await Promise.all(
      docs.map((doc) =>
        request(app)
          .patch(`/api/admin/certificates/${doc._id}/status`)
          .set("Authorization", `Bearer ${adminToken}`)
          .send({ status: "approved" })
      )
    );

    const year = new Date().getFullYear();
    const certNumbers = responses.map((res) => {
      expect(res.status).toBe(200);
      expect(res.body.certificateNumber).toMatch(new RegExp(`^ARV/${year}/\\d{4}$`));
      return res.body.certificateNumber;
    });

    expect(new Set(certNumbers).size).toBe(20);

    // Re-approving does not regenerate existing certificateNumber
    const again = await request(app)
      .patch(`/api/admin/certificates/${docs[0]._id}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "approved" });
    expect(again.status).toBe(200);
    expect(again.body.certificateNumber).toBe(certNumbers[0]);
  });

  it("verifies approved certificate publicly without leaking PII, and rejects pending/unknown", async () => {
    const year = new Date().getFullYear();
    await CertificateRequest.deleteMany({});
    await Counter.deleteMany({});

    const approved = await CertificateRequest.create({
      user: testUser._id,
      userName: "Verified Person",
      email: "private@test.org",
      certificateType: "internship",
      role: "Intern",
      programName: "Education Drive",
      durationStart: new Date("2026-01-01"),
      durationEnd: new Date("2026-03-01"),
      description: "Private work description",
      status: "approved",
      certificateNumber: `ARV/${year}/0042`,
      issuedAt: new Date("2026-03-05"),
    });

    const pending = await CertificateRequest.create({
      user: testUser._id,
      userName: "Pending Person",
      email: "pending@test.org",
      certificateType: "volunteering",
      role: "Volunteer",
      programName: "Food Drive",
      durationStart: new Date("2026-01-01"),
      durationEnd: new Date("2026-02-01"),
      description: "Pending work",
      status: "pending",
      certificateNumber: `ARV/${year}/0043`,
    });

    const okRes = await request(app).get(
      `/api/certificates/verify/${encodeURIComponent(approved.certificateNumber)}`
    );
    expect(okRes.status).toBe(200);
    expect(okRes.body).toMatchObject({
      valid: true,
      userName: "Verified Person",
      certificateType: "internship",
      role: "Intern",
      programName: "Education Drive",
    });
    expect(okRes.body.durationStart).toBeTruthy();
    expect(okRes.body.durationEnd).toBeTruthy();
    expect(okRes.body.issuedAt).toBeTruthy();
    expect(okRes.body.email).toBeUndefined();
    expect(okRes.body.user).toBeUndefined();
    expect(okRes.body.description).toBeUndefined();

    const pendingRes = await request(app).get(
      `/api/certificates/verify/${encodeURIComponent(pending.certificateNumber)}`
    );
    expect(pendingRes.status).toBe(404);
    expect(pendingRes.body).toEqual({ valid: false });

    const unknownRes = await request(app).get(
      `/api/certificates/verify/${encodeURIComponent(`ARV/${year}/9999`)}`
    );
    expect(unknownRes.status).toBe(404);
    expect(unknownRes.body).toEqual({ valid: false });
  });
});

describe("Drive Create, Edit (with image replace), and Delete", () => {
  it("creates, edits, toggles, and deletes a drive with Cloudinary cleanup", async () => {
    const createRes = await request(app)
      .post("/api/admin/drives")
      .set("Authorization", `Bearer ${adminToken}`)
      .field("category", "Food Drive")
      .field("location", "Civil Lines")
      .field("description", "Initial description")
      .field("dateTime", new Date().toISOString())
      .attach("image", Buffer.from("fake-image-1"), "drive1.png");

    expect(createRes.status).toBe(201);
    const driveId = createRes.body._id;
    const oldPublicId = createRes.body.imagePublicId;
    expect(oldPublicId).toBeTruthy();

    const editRes = await request(app)
      .put(`/api/admin/drives/${driveId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .field("location", "Sangam Ghat")
      .field("description", "Updated description")
      .attach("image", Buffer.from("fake-image-2"), "drive2.png");

    expect(editRes.status).toBe(200);
    expect(editRes.body.location).toBe("Sangam Ghat");
    expect(editRes.body.description).toBe("Updated description");
    expect(editRes.body.imagePublicId).not.toBe(oldPublicId);
    expect(mockCloudinaryDestroy).toHaveBeenCalledWith(oldPublicId);

    const deleteRes = await request(app)
      .delete(`/api/admin/drives/${driveId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(deleteRes.status).toBe(200);
    expect(mockCloudinaryDestroy).toHaveBeenCalledWith(editRes.body.imagePublicId);
  });

  it("cleans up uploaded drive image when validation fails on POST /api/admin/drives", async () => {
    const res = await request(app)
      .post("/api/admin/drives")
      .set("Authorization", `Bearer ${adminToken}`)
      .field("category", "Food Drive")
      // missing location
      .field("description", "Missing location test")
      .field("dateTime", new Date().toISOString())
      .attach("image", Buffer.from("orphan-image"), "orphan.png");

    expect(res.status).toBe(400);
    expect(mockCloudinaryDestroy).toHaveBeenCalledTimes(1);
    expect(mockCloudinaryDestroy.mock.calls[0][0]).toMatch(/^arv-test\/images\/mock-file-\d+$/);
  });

  it("cleans up uploaded raw resume on internship validation failure and on admin delete", async () => {
    const badRes = await request(app)
      .post("/api/internship/apply")
      .field("fullName", "Bad Intern")
      // missing email and other required fields
      .attach("resume", Buffer.from("%PDF-1.4"), "bad.pdf");

    expect(badRes.status).toBe(400);
    expect(mockCloudinaryDestroy).toHaveBeenCalledTimes(1);
    expect(mockCloudinaryDestroy).toHaveBeenCalledWith(
      expect.stringMatching(/^arv-test\/resumes\/mock-file-\d+$/),
      { resource_type: "raw", type: "authenticated" }
    );

    mockCloudinaryDestroy.mockClear();
    const okRes = await request(app)
      .post("/api/internship/apply")
      .field("fullName", "Good Intern")
      .field("email", "goodintern@test.org")
      .field("phone", "1234567890")
      .field("cityState", "Prayagraj")
      .field("college", "Test University")
      .field("fieldOfStudy", "CS")
      .field("areasOfInterest", JSON.stringify(["Education"]))
      .field("consent", "true")
      .attach("resume", Buffer.from("%PDF-1.4"), "good.pdf");

    expect(okRes.status).toBe(201);

    const listRes = await request(app)
      .get("/api/admin/internships")
      .set("Authorization", `Bearer ${adminToken}`);
    const created = listRes.body.items.find((i) => i.email === "goodintern@test.org");
    expect(created).toBeTruthy();

    const delRes = await request(app)
      .delete(`/api/admin/internships/${created._id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(delRes.status).toBe(200);
    expect(mockCloudinaryDestroy).toHaveBeenCalledWith(
      expect.stringMatching(/^arv-test\/resumes\/mock-file-\d+$/),
      { resource_type: "raw", type: "authenticated" }
    );
  });
});

describe("Admin Pagination Shape & New Admin Endpoints", () => {
  it("returns { items, total, page, limit } across admin list endpoints", async () => {
    await Contact.create([
      { name: "C1", email: "c1@test.org", message: "M1" },
      { name: "C2", email: "c2@test.org", message: "M2" },
      { name: "C3", email: "c3@test.org", message: "M3" },
    ]);
    await Volunteer.create([
      { name: "V1", email: "v1@test.org" },
      { name: "V2", email: "v2@test.org" },
      { name: "V3", email: "v3@test.org" },
    ]);

    const endpoints = [
      "/api/admin/certificates",
      "/api/admin/contributions",
      "/api/admin/drives",
      "/api/admin/images",
      "/api/admin/internships",
      "/api/admin/partnerships",
      "/api/admin/contacts",
      "/api/admin/volunteers",
      "/api/admin/subscribers",
    ];

    for (const ep of endpoints) {
      const res = await request(app)
        .get(`${ep}?page=1&limit=2`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.items.length).toBeLessThanOrEqual(2);
      expect(typeof res.body.total).toBe("number");
      expect(res.body.page).toBe(1);
      expect(res.body.limit).toBe(2);
    }
  });

  it("filters GET /api/admin/drives by ?active=true and returns exact total above page size", async () => {
    await Drive.deleteMany({});
    await Drive.insertMany(
      Array.from({ length: 60 }, (_, i) => ({
        category: "Food Drive",
        location: `Loc ${i}`,
        description: `Desc ${i}`,
        dateTime: new Date(),
        active: i < 55,
      }))
    );

    const allRes = await request(app)
      .get("/api/admin/drives?page=1&limit=50")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(allRes.status).toBe(200);
    expect(allRes.body.items).toHaveLength(50);
    expect(allRes.body.total).toBe(60);

    const activeRes = await request(app)
      .get("/api/admin/drives?active=true&page=1&limit=1")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(activeRes.status).toBe(200);
    expect(activeRes.body.total).toBe(55);
  });

  it("exports subscribers CSV", async () => {
    const res = await request(app)
      .get("/api/admin/subscribers/export.csv")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/csv");
    expect(res.text).toContain("email,active,subscribedAt");
  });
});

describe("Rate Limiting", () => {
  it("allows 60 consecutive GETs to /api/content from one IP even when rate limiting is active", async () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      for (let i = 0; i < 60; i += 1) {
        const res = await request(app)
          .get("/api/content")
          .set("X-Forwarded-For", "203.0.113.50");
        expect(res.status).toBe(200);
      }
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });

  it("blocks the 11th failed admin login with 429 while skipping successful logins", async () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      // Successful login should not consume failure budget
      const okRes = await request(app)
        .post("/api/admin/login")
        .set("X-Forwarded-For", "203.0.113.51")
        .send({ email: "admin@test.org", password: "StrongPassword123!" });
      expect(okRes.status).toBe(200);

      for (let i = 0; i < 10; i += 1) {
        const failRes = await request(app)
          .post("/api/admin/login")
          .set("X-Forwarded-For", "203.0.113.51")
          .send({ email: "admin@test.org", password: "WrongPassword" });
        expect(failRes.status).toBe(400);
      }

      const blockedRes = await request(app)
        .post("/api/admin/login")
        .set("X-Forwarded-For", "203.0.113.51")
        .send({ email: "admin@test.org", password: "WrongPassword" });
      expect(blockedRes.status).toBe(429);
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });
});

describe("Caching & Cache-Control", () => {
  it("coalesces parallel GETs to /api/content into one DB query and sets Cache-Control", async () => {
    cache.clear();
    const findSpy = jest.spyOn(Content, "find");
    try {
      const [res1, res2] = await Promise.all([
        request(app).get("/api/content"),
        request(app).get("/api/content"),
      ]);
      expect(res1.status).toBe(200);
      expect(res2.status).toBe(200);
      expect(findSpy).toHaveBeenCalledTimes(1);
      expect(res1.headers["cache-control"]).toBe("public, max-age=60, stale-while-revalidate=600");
    } finally {
      findSpy.mockRestore();
    }
  });

  it("clears content cache on admin update so the next GET returns the updated value", async () => {
    cache.clear("content:");
    await Content.findOneAndUpdate(
      { key: "home:test:banner" },
      { value: "Initial Banner", type: "text" },
      { upsert: true }
    );

    const first = await request(app).get("/api/content");
    expect(first.status).toBe(200);
    expect(first.body.content["home:test:banner"].value).toBe("Initial Banner");

    const updateRes = await request(app)
      .put(`/api/admin/content/${encodeURIComponent("home:test:banner")}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ value: "Updated Banner", type: "text" });
    expect(updateRes.status).toBe(200);
    expect(updateRes.headers["cache-control"]).toBe("no-store");

    const second = await request(app).get("/api/content");
    expect(second.status).toBe(200);
    expect(second.body.content["home:test:banner"].value).toBe("Updated Banner");
  });

  it("sets public Cache-Control on /api/images and /api/drives public GETs and no-store on admin GETs", async () => {
    const publicEndpoints = [
      "/api/images",
      "/api/images/placed",
      "/api/drives/public",
      "/api/drives/latest",
    ];
    for (const ep of publicEndpoints) {
      const res = await request(app).get(ep);
      expect(res.status).toBe(200);
      expect(res.headers["cache-control"]).toBe("public, max-age=60, stale-while-revalidate=600");
    }

    const adminRes = await request(app)
      .get("/api/admin/content")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(200);
    expect(adminRes.headers["cache-control"]).toBe("no-store");
  });
});

describe("Email Delivery Status & Tracking", () => {
  it("still returns 201 and marks emailStatus='failed' when mailer rejects", async () => {
    mockSendMail.mockRejectedValueOnce(new Error("SMTP blocked"));
    const res = await request(app).post("/api/contact").send({
      name: "Mailer Fail User",
      email: "failmail@test.org",
      phone: "9999999999",
      message: "Checking fallback tracking",
      consent: true,
    });
    expect(res.status).toBe(201);

    const saved = await waitForEmailStatus(Contact, { email: "failmail@test.org" }, "failed");
    expect(saved).toBeTruthy();
    expect(saved.emailStatus).toBe("failed");
    expect(saved.emailError).toContain("SMTP blocked");
  });

  it("marks emailStatus='sent' when mailer succeeds", async () => {
    const res = await request(app).post("/api/contact").send({
      name: "Mailer Ok User",
      email: "okmail@test.org",
      phone: "9999999999",
      message: "Checking sent status",
      consent: true,
    });
    expect(res.status).toBe(201);

    const saved = await waitForEmailStatus(Contact, { email: "okmail@test.org" }, "sent");
    expect(saved).toBeTruthy();
    expect(saved.emailStatus).toBe("sent");
    expect(saved.emailError).toBeNull();
  });
});

describe("DPDP Privacy, Consent, Private Resumes & Retention", () => {
  it("rejects form submissions missing consent with 400 and stores consentAt when provided", async () => {
    const noConsent = await request(app).post("/api/contact").send({
      name: "No Consent",
      email: "noconsent@test.org",
      phone: "9999999999",
      message: "Missing consent",
    });
    expect(noConsent.status).toBe(400);

    const withConsent = await request(app).post("/api/contact").send({
      name: "With Consent",
      email: "withconsent@test.org",
      phone: "9999999999",
      message: "Has consent",
      consent: true,
    });
    expect(withConsent.status).toBe(201);

    const saved = await Contact.findOne({ email: "withconsent@test.org" }).lean();
    expect(saved).toBeTruthy();
    expect(saved.consentAt).toBeInstanceOf(Date);
  });

  it("requires an admin token to fetch a signed private internship resume URL", async () => {
    mockPrivateDownloadUrl.mockClear();
    const applyRes = await request(app)
      .post("/api/internship/apply")
      .field("fullName", "Private Resume Intern")
      .field("email", "privresume@test.org")
      .field("phone", "9876543210")
      .field("cityState", "Prayagraj")
      .field("college", "IIT")
      .field("fieldOfStudy", "CS")
      .field("areasOfInterest", JSON.stringify(["Education"]))
      .field("consent", "true")
      .attach("resume", Buffer.from("%PDF-1.4"), "private-cv.pdf");
    expect(applyRes.status).toBe(201);

    const doc = await InternshipApplication.findOne({ email: "privresume@test.org" }).lean();
    expect(doc).toBeTruthy();
    expect(doc.resume).toContain("/raw/authenticated/");

    // Unauthenticated rejected with 401
    const unauth = await request(app).get(`/api/admin/internships/${doc._id}/resume`);
    expect(unauth.status).toBe(401);

    // User token rejected with 401
    const userRes = await request(app)
      .get(`/api/admin/internships/${doc._id}/resume`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(userRes.status).toBe(401);

    // Admin token receives signed URL without leaking raw permanent public URL
    const adminRes = await request(app)
      .get(`/api/admin/internships/${doc._id}/resume`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.url).toContain("/raw/authenticated/signed/");
    expect(mockPrivateDownloadUrl).toHaveBeenCalledWith(
      doc.resumePublicId,
      "",
      expect.objectContaining({
        resource_type: "raw",
        type: "authenticated",
        expires_at: expect.any(Number),
      })
    );
  });

  it("retention dry-run counts expired closed records without deleting anything", async () => {
    const oldDate = new Date();
    oldDate.setMonth(oldDate.getMonth() - 30);

    const oldContact = await Contact.create({
      name: "Old Closed",
      email: "oldclosed@test.org",
      message: "Old",
      status: "closed",
      createdAt: oldDate,
    });
    const oldInternship = await InternshipApplication.create({
      fullName: "Old Intern",
      email: "oldintern@test.org",
      phone: "9999999999",
      cityState: "Prayagraj",
      college: "ABC",
      fieldOfStudy: "BA",
      areasOfInterest: ["Field Work"],
      resumePublicId: "arv_resumes/old-cv",
      resume: "https://res.cloudinary.com/test/raw/authenticated/v1/arv_resumes/old-cv.pdf",
      createdAt: oldDate,
    });

    const dryResult = await runRetention({ apply: false, retentionMonths: 24 });
    expect(dryResult.mode).toBe("dry-run");
    expect(dryResult.counts.contacts).toBeGreaterThanOrEqual(1);
    expect(dryResult.counts.internships).toBeGreaterThanOrEqual(1);
    expect(dryResult.deleted).toBeNull();

    // Verify nothing deleted and Cloudinary not called during dry-run
    expect(await Contact.findById(oldContact._id)).toBeTruthy();
    expect(await InternshipApplication.findById(oldInternship._id)).toBeTruthy();
    expect(mockCloudinaryDestroy).not.toHaveBeenCalled();

    // Cleanup records inserted for this test
    await Contact.deleteOne({ _id: oldContact._id });
    await InternshipApplication.deleteOne({ _id: oldInternship._id });
  });
});

describe("Admin Safety: Roles, Session Revocation & Audit Log", () => {
  it("returns 403 when an editor attempts owner-only actions such as content reset", async () => {
    const editor = await Admin.create({
      username: "editoradmin",
      email: "editor@test.org",
      password: "EditorPassword123!",
      role: "editor",
    });

    const loginRes = await request(app)
      .post("/api/admin/login")
      .send({ email: editor.email, password: "EditorPassword123!" });
    expect(loginRes.status).toBe(200);
    const editorToken = loginRes.body.token;
    expect(loginRes.body.admin.role).toBe("editor");

    const meRes = await request(app)
      .get("/api/admin/me")
      .set("Authorization", `Bearer ${editorToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.role).toBe("editor");

    const resetRes = await request(app)
      .post("/api/admin/content/reset")
      .set("Authorization", `Bearer ${editorToken}`);
    expect(resetRes.status).toBe(403);

    const auditRes = await request(app)
      .get("/api/admin/audit")
      .set("Authorization", `Bearer ${editorToken}`);
    expect(auditRes.status).toBe(403);

    const exportRes = await request(app)
      .get("/api/admin/subscribers/export.csv")
      .set("Authorization", `Bearer ${editorToken}`);
    expect(exportRes.status).toBe(403);

    await Admin.deleteOne({ _id: editor._id });
  });

  it("bumping tokenVersion via POST /api/admin/logout-all invalidates existing tokens with 401", async () => {
    const revokeRes = await request(app)
      .post("/api/admin/logout-all")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(revokeRes.status).toBe(200);

    const staleRes = await request(app)
      .get("/api/admin/me")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(staleRes.status).toBe(401);

    // Re-authenticate as owner so adminToken stays valid
    const relogin = await request(app)
      .post("/api/admin/login")
      .send({ email: "admin@test.org", password: "StrongPassword123!" });
    expect(relogin.status).toBe(200);
    adminToken = relogin.body.token;
  });

  it("approving a certificate creates an audit log entry readable via GET /api/admin/audit", async () => {
    await AuditLog.deleteMany({});
    const pending = await CertificateRequest.create({
      user: testUser._id,
      userName: "Audited Recipient",
      email: "audited@test.org",
      certificateType: "volunteering",
      role: "Volunteer",
      programName: "Audit Drive",
      durationStart: new Date("2026-01-01"),
      durationEnd: new Date("2026-02-01"),
      description: "Volunteered in camp",
    });

    const approveRes = await request(app)
      .patch(`/api/admin/certificates/${pending._id}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "approved" });
    expect(approveRes.status).toBe(200);

    const auditList = await request(app)
      .get("/api/admin/audit")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(auditList.status).toBe(200);
    expect(Array.isArray(auditList.body.items)).toBe(true);
    const entry = auditList.body.items.find(
      (item) => item.action === "certificate.approved" && item.targetId === String(pending._id)
    );
    expect(entry).toBeTruthy();
    expect(entry.targetType).toBe("CertificateRequest");
  });
});

describe("Environment Separation & Safe Content Seeding", () => {
  it("seeding twice is a no-op and preserves existing values, while adding a single missing key", async () => {
    await Content.deleteMany({});
    await seedContentIfEmpty();
    const expectedCount = Object.keys(DEFAULT_CONTENT).length;
    expect(await Content.countDocuments()).toBe(expectedCount);

    // Customize one key and verify seeding again does not overwrite it
    await Content.updateOne({ key: "home:hero:tagline" }, { $set: { value: "Custom Tagline" } });
    await seedContentIfEmpty();
    expect(await Content.countDocuments()).toBe(expectedCount);
    expect((await Content.findOne({ key: "home:hero:tagline" }).lean()).value).toBe("Custom Tagline");

    // Remove one key, re-seed, and expect only that key restored while Custom Tagline stays
    await Content.deleteOne({ key: "about:main:vision" });
    expect(await Content.countDocuments()).toBe(expectedCount - 1);
    await seedContentIfEmpty();
    expect(await Content.countDocuments()).toBe(expectedCount);
    expect((await Content.findOne({ key: "about:main:vision" }).lean()).value).toBe(
      DEFAULT_CONTENT["about:main:vision"].value
    );
    expect((await Content.findOne({ key: "home:hero:tagline" }).lean()).value).toBe("Custom Tagline");
  });

  it("resetting content overwrites with defaults via bulkWrite without deleting the collection", async () => {
    const deleteManySpy = jest.spyOn(Content, "deleteMany");
    try {
      const resetRes = await request(app)
        .post("/api/admin/content/reset")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(resetRes.status).toBe(200);
      expect(deleteManySpy).not.toHaveBeenCalled();
      expect(await Content.countDocuments()).toBeGreaterThanOrEqual(
        Object.keys(DEFAULT_CONTENT).length
      );
      expect((await Content.findOne({ key: "home:hero:tagline" }).lean()).value).toBe(
        DEFAULT_CONTENT["home:hero:tagline"].value
      );
    } finally {
      deleteManySpy.mockRestore();
    }
  });

  it("checkProdEnv rejects example placeholders, localhost CORS, and test Cloudinary folder", () => {
    const bad = checkProdEnv({
      JWT_SECRET: "replace-with-a-long-random-user-jwt-secret",
      ADMIN_JWT_SECRET: "replace-with-a-different-long-random-admin-jwt-secret",
      FRONTEND_URLS: "http://localhost:5173,https://arvfoundation.org",
      PUBLIC_SITE_URL: "http://localhost:5173",
      CLOUDINARY_FOLDER: "arv-test",
    });
    expect(bad.ok).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(4);

    const missingSiteUrl = checkProdEnv({
      MONGODB_URI: "mongodb+srv://produser:prodpass@prod.mongodb.net/arv_prod",
      JWT_SECRET: "super-unique-prod-user-secret-xyz-123",
      ADMIN_JWT_SECRET: "super-unique-prod-admin-secret-abc-456",
      UNSUBSCRIBE_SECRET: "super-unique-prod-unsub-secret-789",
      CLOUDINARY_CLOUD_NAME: "arv-prod-cloud",
      CLOUDINARY_API_KEY: "987654321",
      CLOUDINARY_API_SECRET: "prod-cld-secret",
      EMAIL_USER: "contact@arvfoundation.org",
      EMAIL_PASS: "prod-app-pass",
      ADMIN_EMAIL: "admin@arvfoundation.org",
      FRONTEND_URLS: "https://arvfoundation.org",
      CLOUDINARY_FOLDER: "arv-prod",
    });
    expect(missingSiteUrl.ok).toBe(false);

    const good = checkProdEnv({
      MONGODB_URI: "mongodb+srv://produser:prodpass@prod.mongodb.net/arv_prod",
      JWT_SECRET: "super-unique-prod-user-secret-xyz-123",
      ADMIN_JWT_SECRET: "super-unique-prod-admin-secret-abc-456",
      UNSUBSCRIBE_SECRET: "super-unique-prod-unsub-secret-789",
      CLOUDINARY_CLOUD_NAME: "arv-prod-cloud",
      CLOUDINARY_API_KEY: "987654321",
      CLOUDINARY_API_SECRET: "prod-cld-secret",
      EMAIL_USER: "contact@arvfoundation.org",
      EMAIL_PASS: "prod-app-pass",
      ADMIN_EMAIL: "admin@arvfoundation.org",
      FRONTEND_URLS: "https://arvfoundation.org",
      PUBLIC_SITE_URL: "https://arvfoundation.org",
      CLOUDINARY_FOLDER: "arv-prod",
    });
    expect(good.ok).toBe(true);
    expect(good.errors).toEqual([]);
  });
});

describe("Password Reset & Change", () => {
  const { spawnSync } = require("node:child_process");
  const path = require("node:path");
  const { hashToken } = require("../utils/resetToken");

  it("1. forgot-password returns identical status and body for existing and unknown email and mails only existing", async () => {
    const user = await User.create({
      username: "Reset User One",
      email: "resetone@test.org",
      phone: "9876543211",
      password: "Password123",
    });

    const resExisting = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "resetone@test.org" });

    const callsAfterExisting = mockSendMail.mock.calls.length;
    expect(callsAfterExisting).toBe(1);

    mockSendMail.mockClear();

    const resUnknown = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "does-not-exist@test.org" });

    expect(resExisting.status).toBe(200);
    expect(resUnknown.status).toBe(resExisting.status);
    expect(resUnknown.body).toEqual(resExisting.body);
    expect(mockSendMail).not.toHaveBeenCalled();

    await User.deleteOne({ _id: user._id });
  });

  it("2. stored resetTokenHash differs from email token and matches hashToken(token)", async () => {
    const user = await User.create({
      username: "Reset User Two",
      email: "resettwo@test.org",
      phone: "9876543212",
      password: "Password123",
    });

    const res = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "resettwo@test.org" });
    expect(res.status).toBe(200);
    expect(mockSendMail).toHaveBeenCalledTimes(1);

    const html = mockSendMail.mock.calls[0][0].html;
    const match = html.match(/token=([a-f0-9]{64})/);
    expect(match).toBeTruthy();
    const rawToken = match[1];

    const updated = await User.findById(user._id).select("+resetTokenHash +resetTokenExpires").lean();
    expect(updated.resetTokenHash).toBeTruthy();
    expect(updated.resetTokenHash).not.toBe(rawToken);
    expect(updated.resetTokenHash).toBe(hashToken(rawToken));

    await User.deleteOne({ _id: user._id });
  });

  it("3 & 4. reset with valid token changes password and rejects reuse on second attempt", async () => {
    const user = await User.create({
      username: "Reset User Three",
      email: "resetthree@test.org",
      phone: "9876543213",
      password: "OldPassword1",
    });

    await request(app).post("/api/auth/forgot-password").send({ email: "resetthree@test.org" });
    const rawToken = mockSendMail.mock.calls[0][0].html.match(/token=([a-f0-9]{64})/)[1];

    const resetRes = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: rawToken, password: "NewPassword9" });
    expect(resetRes.status).toBe(200);

    const oldLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: "resetthree@test.org", password: "OldPassword1" });
    expect(oldLogin.status).toBe(400);

    const newLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: "resetthree@test.org", password: "NewPassword9" });
    expect(newLogin.status).toBe(200);

    const reuseRes = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: rawToken, password: "AnotherPassword9" });
    expect(reuseRes.status).toBe(400);

    await User.deleteOne({ _id: user._id });
  });

  it("5. rejects an expired reset token with 400", async () => {
    const user = await User.create({
      username: "Expired Token User",
      email: "expired@test.org",
      phone: "9876543214",
      password: "Password123",
    });

    await request(app).post("/api/auth/forgot-password").send({ email: "expired@test.org" });
    const rawToken = mockSendMail.mock.calls[0][0].html.match(/token=([a-f0-9]{64})/)[1];

    await User.updateOne(
      { _id: user._id },
      { $set: { resetTokenExpires: new Date(Date.now() - 60 * 1000) } }
    );

    const expiredRes = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: rawToken, password: "NewPassword1" });
    expect(expiredRes.status).toBe(400);

    await User.deleteOne({ _id: user._id });
  });

  it("6. rejects malformed token without querying User/Admin findOneAndUpdate", async () => {
    const userSpy = jest.spyOn(User, "findOneAndUpdate");
    const adminSpy = jest.spyOn(Admin, "findOneAndUpdate");
    try {
      const badUserRes = await request(app)
        .post("/api/auth/reset-password")
        .send({ token: "not-a-valid-hex-token", password: "NewPassword1" });
      expect(badUserRes.status).toBe(400);
      expect(userSpy).not.toHaveBeenCalled();

      const badAdminRes = await request(app)
        .post("/api/admin/reset-password")
        .send({ token: "Z".repeat(64), password: "NewPassword1" });
      expect(badAdminRes.status).toBe(400);
      expect(adminSpy).not.toHaveBeenCalled();
    } finally {
      userSpy.mockRestore();
      adminSpy.mockRestore();
    }
  });

  it("7. revokes pre-reset login tokens via tokenVersion bump for both users and admins", async () => {
    const user = await User.create({
      username: "Revoke Reset User",
      email: "revoker@test.org",
      phone: "9876543215",
      password: "Password123",
    });
    const tempAdmin = await Admin.create({
      username: "revokeresetadmin",
      email: "revokeradmin@test.org",
      password: "AdminPassword1",
      role: "editor",
    });

    const userLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: "revoker@test.org", password: "Password123" });
    const adminLogin = await request(app)
      .post("/api/admin/login")
      .send({ email: "revokeradmin@test.org", password: "AdminPassword1" });

    mockSendMail.mockClear();
    await request(app).post("/api/auth/forgot-password").send({ email: "revoker@test.org" });
    const userTokenReset = mockSendMail.mock.calls[0][0].html.match(/token=([a-f0-9]{64})/)[1];
    await request(app)
      .post("/api/auth/reset-password")
      .send({ token: userTokenReset, password: "Password456" });

    const oldUserMe = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${userLogin.body.token}`);
    expect(oldUserMe.status).toBe(401);

    mockSendMail.mockClear();
    await request(app).post("/api/admin/forgot-password").send({ email: "revokeradmin@test.org" });
    const adminTokenReset = mockSendMail.mock.calls[0][0].html.match(/token=([a-f0-9]{64})/)[1];
    await request(app)
      .post("/api/admin/reset-password")
      .send({ token: adminTokenReset, password: "AdminPassword2" });

    const oldAdminMe = await request(app)
      .get("/api/admin/me")
      .set("Authorization", `Bearer ${adminLogin.body.token}`);
    expect(oldAdminMe.status).toBe(401);

    await User.deleteOne({ _id: user._id });
    await Admin.deleteOne({ _id: tempAdmin._id });
  });

  it("8. two parallel reset requests with the same token succeed for exactly one", async () => {
    const user = await User.create({
      username: "Parallel Reset User",
      email: "parallelreset@test.org",
      phone: "9876543216",
      password: "Password123",
    });

    await request(app).post("/api/auth/forgot-password").send({ email: "parallelreset@test.org" });
    const rawToken = mockSendMail.mock.calls[0][0].html.match(/token=([a-f0-9]{64})/)[1];

    const [r1, r2] = await Promise.all([
      request(app)
        .post("/api/auth/reset-password")
        .send({ token: rawToken, password: "ParallelPassword1" }),
      request(app)
        .post("/api/auth/reset-password")
        .send({ token: rawToken, password: "ParallelPassword2" }),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 400]);

    await User.deleteOne({ _id: user._id });
  });

  it("9. rejects weak passwords with 400 on signup, reset, and change", async () => {
    const signupShort = await request(app).post("/api/auth/signup").send({
      username: "Weak User",
      email: "weak@test.org",
      phone: "9876543217",
      password: "Abc1",
      consent: true,
    });
    expect(signupShort.status).toBe(400);

    const signupNoNum = await request(app).post("/api/auth/signup").send({
      username: "Weak User",
      email: "weak@test.org",
      phone: "9876543217",
      password: "OnlyLettersPassword",
      consent: true,
    });
    expect(signupNoNum.status).toBe(400);

    const resetWeak = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: "a".repeat(64), password: "12345678" });
    expect(resetWeak.status).toBe(400);

    const changeWeak = await request(app)
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ currentPassword: "UserPass123!", newPassword: "short1" });
    expect(changeWeak.status).toBe(400);
  });

  it("10. change-password rejects wrong current, returns valid new token, and revokes old token", async () => {
    const user = await User.create({
      username: "Change User",
      email: "changeuser@test.org",
      phone: "9876543218",
      password: "StartPassword1",
    });

    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "changeuser@test.org", password: "StartPassword1" });
    const oldToken = loginRes.body.token;

    const wrongRes = await request(app)
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${oldToken}`)
      .send({ currentPassword: "WrongPassword1", newPassword: "NextPassword2" });
    expect(wrongRes.status).toBe(400);
    expect(wrongRes.body.message).toBe("Current password is incorrect");

    const okRes = await request(app)
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${oldToken}`)
      .send({ currentPassword: "StartPassword1", newPassword: "NextPassword2" });
    expect(okRes.status).toBe(200);
    expect(okRes.body.success).toBe(true);
    expect(okRes.body.token).toBeTruthy();

    const oldMe = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${oldToken}`);
    expect(oldMe.status).toBe(401);

    const newMe = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${okRes.body.token}`);
    expect(newMe.status).toBe(200);
    expect(newMe.body.email).toBe("changeuser@test.org");

    await User.deleteOne({ _id: user._id });
  });

  it("11 & 12. admin forgot/reset/change writes sanitized AuditLogs and send-reset enforces owner/target rules", async () => {
    await AuditLog.deleteMany({});
    const editor = await Admin.create({
      username: "audeditor",
      email: "audeditor@test.org",
      password: "EditorPassword1",
      role: "editor",
    });

    const editorLogin = await request(app)
      .post("/api/admin/login")
      .send({ email: "audeditor@test.org", password: "EditorPassword1" });
    const editorToken = editorLogin.body.token;

    // 12a: editor cannot send-reset -> 403
    const forbiddenSend = await request(app)
      .post(`/api/admin/admins/${editor._id}/send-reset`)
      .set("Authorization", `Bearer ${editorToken}`);
    expect(forbiddenSend.status).toBe(403);

    // 12b: owner targeting self -> 400
    const meRes = await request(app)
      .get("/api/admin/me")
      .set("Authorization", `Bearer ${adminToken}`);
    const selfSend = await request(app)
      .post(`/api/admin/admins/${meRes.body.id}/send-reset`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(selfSend.status).toBe(400);

    // 12c: owner targeting editor -> 200 and sends &type=admin link
    mockSendMail.mockClear();
    const okSend = await request(app)
      .post(`/api/admin/admins/${editor._id}/send-reset`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(okSend.status).toBe(200);
    expect(mockSendMail).toHaveBeenCalledTimes(1);
    const sendHtml = mockSendMail.mock.calls[0][0].html;
    expect(sendHtml.replaceAll("&amp;", "&")).toContain("&type=admin");

    const resetToken = sendHtml.match(/token=([a-f0-9]{64})/)[1];

    // Admin resets password via token
    const adminResetRes = await request(app)
      .post("/api/admin/reset-password")
      .send({ token: resetToken, password: "EditorPassword2" });
    expect(adminResetRes.status).toBe(200);

    // Log in with new password and change password
    const newLogin = await request(app)
      .post("/api/admin/login")
      .send({ email: "audeditor@test.org", password: "EditorPassword2" });
    expect(newLogin.status).toBe(200);

    const adminChangeRes = await request(app)
      .post("/api/admin/change-password")
      .set("Authorization", `Bearer ${newLogin.body.token}`)
      .send({ currentPassword: "EditorPassword2", newPassword: "EditorPassword3" });
    expect(adminChangeRes.status).toBe(200);

    const logs = await AuditLog.find().lean();
    const actions = logs.map((l) => l.action);
    expect(actions).toContain("admin.password_reset_requested");
    expect(actions).toContain("admin.password_reset");
    expect(actions).toContain("admin.password_changed");

    for (const entry of logs) {
      const serialized = JSON.stringify(entry);
      expect(serialized).not.toContain(resetToken);
      expect(serialized).not.toContain("EditorPassword2");
      expect(serialized).not.toContain("EditorPassword3");
    }

    await Admin.deleteOne({ _id: editor._id });
  });

  it("13. rate limits the 4th forgot-password request for the same email with 429 when RATE_LIMIT_IN_TEST=true", async () => {
    const prevFlag = process.env.RATE_LIMIT_IN_TEST;
    process.env.RATE_LIMIT_IN_TEST = "true";
    try {
      const targetEmail = `ratelimit-fp-${Date.now()}@test.org`;
      for (let i = 0; i < 3; i += 1) {
        const okRes = await request(app)
          .post("/api/auth/forgot-password")
          .set("X-Forwarded-For", `203.0.113.${80 + i}`)
          .send({ email: targetEmail });
        expect(okRes.status).toBe(200);
      }

      const blockedRes = await request(app)
        .post("/api/auth/forgot-password")
        .set("X-Forwarded-For", "203.0.113.99")
        .send({ email: targetEmail.toUpperCase() });
      expect(blockedRes.status).toBe(429);
    } finally {
      if (prevFlag === undefined) {
        delete process.env.RATE_LIMIT_IN_TEST;
      } else {
        process.env.RATE_LIMIT_IN_TEST = prevFlag;
      }
    }
  });

  it("14. reset-admin-password.js CLI updates password, bumps tokenVersion, logs audit, and rejects weak password", async () => {
    const cliAdmin = await Admin.create({
      username: "cliadmin",
      email: "cliadmin@test.org",
      password: "CliStartPassword1",
      role: "owner",
    });

    const scriptPath = path.resolve(__dirname, "../scripts/reset-admin-password.js");
    const mongoUri = mongoServer.getUri();

    const weakProc = spawnSync(
      process.execPath,
      [scriptPath, "--email", "cliadmin@test.org"],
      {
        env: {
          ...process.env,
          MONGODB_URI: mongoUri,
          NEW_ADMIN_PASSWORD: "weak",
        },
        encoding: "utf8",
      }
    );
    expect(weakProc.status).toBe(1);

    const okProc = spawnSync(
      process.execPath,
      [scriptPath, "--email", "cliadmin@test.org"],
      {
        env: {
          ...process.env,
          MONGODB_URI: mongoUri,
          NEW_ADMIN_PASSWORD: "CliNewPassword99",
        },
        encoding: "utf8",
      }
    );
    expect(okProc.status).toBe(0);
    expect(okProc.stdout).toContain("Password updated for cliadmin@test.org");

    const reloaded = await Admin.findById(cliAdmin._id).select("+password").lean();
    expect(reloaded.tokenVersion).toBe(1);

    const loginNew = await request(app)
      .post("/api/admin/login")
      .send({ email: "cliadmin@test.org", password: "CliNewPassword99" });
    expect(loginNew.status).toBe(200);

    const cliAudit = await AuditLog.findOne({
      action: "admin.password_reset_cli",
      targetId: String(cliAdmin._id),
    }).lean();
    expect(cliAudit).toBeTruthy();
    expect(cliAudit.adminId).toBeNull();
    expect(cliAudit.meta).toEqual({ via: "cli" });

    await Admin.deleteOne({ _id: cliAdmin._id });
  });

  it("15. /api/auth/me, /api/admin/me, and /api/admin/admins never expose sensitive password or reset fields", async () => {
    const userMe = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${userToken}`);
    expect(userMe.status).toBe(200);
    expect(userMe.body).not.toHaveProperty("password");
    expect(userMe.body).not.toHaveProperty("resetTokenHash");
    expect(userMe.body).not.toHaveProperty("resetTokenExpires");

    const adminMe = await request(app)
      .get("/api/admin/me")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(adminMe.status).toBe(200);
    expect(adminMe.body).not.toHaveProperty("password");
    expect(adminMe.body).not.toHaveProperty("resetTokenHash");
    expect(adminMe.body).not.toHaveProperty("resetTokenExpires");

    const adminsRes = await request(app)
      .get("/api/admin/admins")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(adminsRes.status).toBe(200);
    expect(Array.isArray(adminsRes.body.items)).toBe(true);
    for (const item of adminsRes.body.items) {
      expect(item).not.toHaveProperty("password");
      expect(item).not.toHaveProperty("resetTokenHash");
      expect(item).not.toHaveProperty("resetTokenExpires");
    }
  });
});
