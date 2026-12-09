const CERTIFICATE_TYPE_KEYS = [
  "appreciation",
  "participation",
  "internship",
  "volunteering",
];

const LEGACY_CERTIFICATE_TYPES = [
  "Volunteer",
  "Internship",
  "Donation",
  "Other",
];

const CERTIFICATE_TYPES = [
  ...CERTIFICATE_TYPE_KEYS,
  ...LEGACY_CERTIFICATE_TYPES,
];

const ROLES = [
  "Volunteer",
  "Intern",
  "Event Coordinator",
  "Social Worker",
];

module.exports = {
  CERTIFICATE_TYPE_KEYS,
  LEGACY_CERTIFICATE_TYPES,
  CERTIFICATE_TYPES,
  ROLES,
};
