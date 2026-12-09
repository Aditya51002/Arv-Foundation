const rateLimit = require("express-rate-limit");

const skipInTest = () => process.env.NODE_ENV === "test";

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

module.exports = { formLimiter, loginLimiter, publicGetLimiter };
