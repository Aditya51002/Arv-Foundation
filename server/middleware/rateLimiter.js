const { rateLimit, ipKeyGenerator } = require("express-rate-limit");

const skipInTest = () =>
  process.env.NODE_ENV === "test" && process.env.RATE_LIMIT_IN_TEST !== "true";

const formLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5, // 5 requests per IP
  skip: skipInTest,
  message: {
    success: false,
    message: "Too many submissions from this IP, please try again after 15 minutes",
    error: "Too many requests",
  },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10, // 10 failed attempts per IP
  skipSuccessfulRequests: true,
  skip: skipInTest,
  message: {
    success: false,
    message: "Too many login attempts from this IP, please try again after 15 minutes",
  },
});

const publicGetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000, // Generous safety net for public read routes behind shared NAT/WiFi
  skip: skipInTest,
  message: {
    success: false,
    message: "Too many requests from this IP, please try again later.",
  },
});

const createForgotPasswordIpLimiter = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10, // 10 requests per 15 min per IP
    skip: skipInTest,
    message: {
      success: false,
      message: "Too many password reset requests, please try again after 15 minutes",
    },
  });

const createForgotPasswordEmailLimiter = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 3, // 3 requests per 15 min per normalised email
    skip: skipInTest,
    keyGenerator: (req) => {
      const rawEmail = req.body?.email;
      if (typeof rawEmail === "string" && rawEmail.trim()) {
        return `fp:${rawEmail.trim().toLowerCase()}`;
      }
      return ipKeyGenerator(req.ip);
    },
    message: {
      success: false,
      message: "Too many password reset requests for this email, please try again after 15 minutes",
    },
  });

const createResetPasswordLimiter = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10, // 10 requests per 15 min per IP
    skip: skipInTest,
    message: {
      success: false,
      message: "Too many password reset attempts, please try again after 15 minutes",
    },
  });

const createChangePasswordLimiter = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5, // 5 failed attempts per 15 min per IP
    skipSuccessfulRequests: true,
    skip: skipInTest,
    message: {
      success: false,
      message: "Too many failed password change attempts, please try again after 15 minutes",
    },
  });

// Separate instances so user and admin routes never share counters
const forgotPasswordIpLimiter = createForgotPasswordIpLimiter();
const forgotPasswordEmailLimiter = createForgotPasswordEmailLimiter();
const resetPasswordLimiter = createResetPasswordLimiter();
const changePasswordLimiter = createChangePasswordLimiter();

const adminForgotPasswordIpLimiter = createForgotPasswordIpLimiter();
const adminForgotPasswordEmailLimiter = createForgotPasswordEmailLimiter();
const adminResetPasswordLimiter = createResetPasswordLimiter();
const adminChangePasswordLimiter = createChangePasswordLimiter();

module.exports = {
  formLimiter,
  loginLimiter,
  publicGetLimiter,
  forgotPasswordIpLimiter,
  forgotPasswordEmailLimiter,
  resetPasswordLimiter,
  changePasswordLimiter,
  adminForgotPasswordIpLimiter,
  adminForgotPasswordEmailLimiter,
  adminResetPasswordLimiter,
  adminChangePasswordLimiter,
  createForgotPasswordIpLimiter,
  createForgotPasswordEmailLimiter,
  createResetPasswordLimiter,
  createChangePasswordLimiter,
};
