export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export const PASSWORD_POLICY_MESSAGE =
  "Password must be 8–128 characters long and include at least one letter and one number.";

export const PASSWORD_POLICY_MESSAGE_HI =
  "पासवर्ड 8–128 अक्षरों का होना चाहिए और इसमें कम से कम एक अक्षर और एक संख्या शामिल होनी चाहिए।";

export function evaluatePassword(password) {
  const value = typeof password === "string" ? password : "";
  const minLengthOk = value.length >= PASSWORD_MIN_LENGTH;
  const maxLengthOk = value.length <= PASSWORD_MAX_LENGTH;
  const hasLetter = /[A-Za-z]/.test(value);
  const hasNumber = /\d/.test(value);
  const valid = minLengthOk && maxLengthOk && hasLetter && hasNumber;

  return {
    valid,
    minLengthOk,
    maxLengthOk,
    hasLetter,
    hasNumber,
    error: valid ? "" : PASSWORD_POLICY_MESSAGE,
  };
}

export function isStrongPassword(password) {
  return evaluatePassword(password).valid;
}
