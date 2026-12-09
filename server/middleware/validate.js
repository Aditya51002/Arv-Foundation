const { body, validationResult } = require("express-validator");

const PASSWORD_POLICY_MESSAGE =
  "Password must be 8–128 characters long and include at least one letter and one number";

function isStrongPassword(value) {
  return (
    typeof value === "string" &&
    value.length >= 8 &&
    value.length <= 128 &&
    /[A-Za-z]/.test(value) &&
    /\d/.test(value)
  );
}

const passwordRule = (field = "password") =>
  body(field)
    .isString()
    .withMessage(PASSWORD_POLICY_MESSAGE)
    .isLength({ min: 8, max: 128 })
    .withMessage(PASSWORD_POLICY_MESSAGE)
    .matches(/[A-Za-z]/)
    .withMessage(PASSWORD_POLICY_MESSAGE)
    .matches(/\d/)
    .withMessage(PASSWORD_POLICY_MESSAGE);

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array().map((e) => e.msg).join(", "),
      error: "Validation failed", // Fallback for differing frontends expecting error property
    });
  }
  next();
};

const requireConsent = body("consent")
  .custom((val) => val === true || val === "true")
  .withMessage("Consent to the Privacy Policy is required");

module.exports = {
  PASSWORD_POLICY_MESSAGE,
  isStrongPassword,
  passwordRule,
  validate,
  requireConsent,
};
