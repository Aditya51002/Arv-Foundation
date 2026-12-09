/**
 * ngoConfig.js — Centralized org configuration for ARV Foundation.
 * All certificate-related org details flow through this file.
 * Update TODO fields with real values before production use.
 */

export const ngoConfig = {
  /** Full registered name of the NGO */
  name: "ARV Foundation",

  /** Logo file path under /public */
  logoUrl: "/ngo-logo.jpeg",

  /** Official seal/stamp image under /public. Set to null to skip seal on PDF. */
  sealUrl: "/Stamp.jpeg",

  /** Signature image under /public. Set to null to skip on PDF. */
  signUrl: "/Sign.jpeg",

  /** Full registered address */
  address: "Prayagraj, India",
  addressHi: "प्रयागराज, भारत",

  /** Official contact email */
  email: "arvcreation@gmail.com",

  /** Official contact phone */
  phone: "+91 85400 78766",

  /** NGO Registration Number (as per Registrar of Societies / relevant authority) */
  registrationNumber: "TODO: NGO Registration Number",

  /** Trust / Society / Section 8 Company Registration Number */
  trustRegistrationNumber: "TODO: Trust/Society Registration Number",

  /** Default signatory shown on certificates — admin can override per certificate */
  defaultSignatory: {
    name: "TODO: President / Director Name",
    designation: "President",
  },

  /** Default place of issue shown on certificates — admin can override per certificate */
  defaultPlaceOfIssue: "India",
};

/**
 * The four certificate types supported.
 * `key`   — stored in the database, used in API calls
 * `label` — full display string shown on the PDF and UI
 */
export const CERTIFICATE_TYPES = [
  { key: "appreciation", label: "Certificate of Appreciation" },
  { key: "participation", label: "Certificate of Participation" },
  { key: "internship", label: "Certificate of Internship" },
  { key: "volunteering", label: "Certificate of Volunteering" },
];

/**
 * The four recipient roles supported on certificates.
 */
export const RECIPIENT_ROLES = [
  "Volunteer",
  "Intern",
  "Event Coordinator",
  "Social Worker",
];

/**
 * Returns the full display label for a given certificate type key.
 * Falls back gracefully if the key is unrecognised (e.g. legacy data).
 *
 * @param {string} typeKey - The key stored in the database.
 * @returns {string} The human-readable certificate title.
 */
export const getCertificateTitle = (typeKey) => {
  const found = CERTIFICATE_TYPES.find((t) => t.key === typeKey);
  if (found) return found.label;
  // Graceful fallback for legacy enum values ("Volunteer", "Internship", etc.)
  const legacyMap = {
    Volunteer: "Certificate of Volunteering",
    Internship: "Certificate of Internship",
    Donation: "Certificate of Appreciation",
    Other: "Certificate of Participation",
  };
  return legacyMap[typeKey] || "Certificate of Appreciation";
};
