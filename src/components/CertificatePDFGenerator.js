import jsPDF from "jspdf";
import { ngoConfig, getCertificateTitle } from "../data/ngoConfig.js";

// ── Image loading helper ────────────────────────────────────────────────────
/**
 * Loads a URL as a base64 data URL.
 * Resolves with { dataUrl, format } on success.
 * Resolves with null on failure (so the caller can degrade gracefully).
 *
 * @param {string} url
 * @returns {Promise<{dataUrl: string, format: string} | null>}
 */
const loadImageAsDataUrl = (url) =>
  new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        const ext = url.split(".").pop().toLowerCase();
        const format = ext === "jpg" || ext === "jpeg" ? "JPEG" : "PNG";
        const dataUrl = canvas.toDataURL(`image/${format.toLowerCase()}`);
        resolve({ dataUrl, format });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });

// ── Date formatting helpers ────────────────────────────────────────────────
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const formatDate = (date) => {
  const d = new Date(date);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const formatDuration = (start, end) =>
  `${formatDate(start)} – ${formatDate(end)}`;

// ── Text wrap helper ───────────────────────────────────────────────────────
/**
 * Splits text into lines that fit within maxWidth at the current font size.
 */
const wrapText = (doc, text, maxWidth) => doc.splitTextToSize(text, maxWidth);

// ══════════════════════════════════════════════════════════════════════════════
// Main export
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Generates and triggers download of a professional PDF certificate.
 *
 * @param {Object} request - Full CertificateRequest document from the API.
 * @returns {Promise<void>}
 */
export const generateCertificatePDF = async (request) => {
  // ── 1. Load images ────────────────────────────────────────────────────────
  const [logoResult, sealResult, signResult] = await Promise.all([
    loadImageAsDataUrl(ngoConfig.logoUrl),
    ngoConfig.sealUrl ? loadImageAsDataUrl(ngoConfig.sealUrl) : Promise.resolve(null),
    ngoConfig.signUrl ? loadImageAsDataUrl(ngoConfig.signUrl) : Promise.resolve(null),
  ]);

  // ── 2. Create PDF ─────────────────────────────────────────────────────────
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  const PAGE_W = 297;
  const PAGE_H = 210;
  const MID_X = PAGE_W / 2;

  // ── 3. Background ─────────────────────────────────────────────────────────
  // Soft cream background
  doc.setFillColor(254, 252, 245);
  doc.rect(0, 0, PAGE_W, PAGE_H, "F");

  // ── 4. Decorative borders ─────────────────────────────────────────────────
  // Outer — deep emerald
  doc.setLineWidth(2.5);
  doc.setDrawColor(20, 90, 60);
  doc.rect(8, 8, PAGE_W - 16, PAGE_H - 16);

  // Inner — amber/gold
  doc.setLineWidth(0.8);
  doc.setDrawColor(180, 130, 30);
  doc.rect(11, 11, PAGE_W - 22, PAGE_H - 22);

  // Decorative corner accents (small squares at each corner)
  doc.setFillColor(20, 90, 60);
  const corners = [[8, 8], [PAGE_W - 13, 8], [8, PAGE_H - 13], [PAGE_W - 13, PAGE_H - 13]];
  corners.forEach(([x, y]) => doc.rect(x, y, 5, 5, "F"));

  // ── 5. Header band ────────────────────────────────────────────────────────
  doc.setFillColor(20, 90, 60);
  doc.rect(11, 11, PAGE_W - 22, 22, "F");

  // ── 6. NGO Logo (top-left inside header) ─────────────────────────────────
  const LOGO_SIZE = 18;
  const LOGO_X = 16;
  const LOGO_Y = 13;
  if (logoResult) {
    doc.addImage(logoResult.dataUrl, logoResult.format, LOGO_X, LOGO_Y, LOGO_SIZE, LOGO_SIZE);
  } else {
    // Placeholder box
    doc.setFillColor(255, 255, 255);
    doc.rect(LOGO_X, LOGO_Y, LOGO_SIZE, LOGO_SIZE, "F");
    doc.setFontSize(6);
    doc.setTextColor(100, 100, 100);
    doc.text("LOGO", LOGO_X + LOGO_SIZE / 2, LOGO_Y + LOGO_SIZE / 2, { align: "center" });
  }

  // ── 7. NGO Name in header ─────────────────────────────────────────────────
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text(ngoConfig.name.toUpperCase(), MID_X, 20, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(200, 230, 210);
  doc.text(
    `Reg. No: ${ngoConfig.registrationNumber}  |  ${ngoConfig.trustRegistrationNumber}`,
    MID_X, 27, { align: "center" }
  );

  // Cert number — top-right of header
  if (request.certificateNumber) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(200, 230, 210);
    doc.text(`Cert No: ${request.certificateNumber}`, PAGE_W - 16, 20, { align: "right" });
    const verifyOrigin = typeof window !== "undefined" ? window.location.origin : "";
    doc.setFontSize(5.5);
    doc.text(
      `Verify at ${verifyOrigin}/verify/${encodeURIComponent(request.certificateNumber)}`,
      PAGE_W - 16,
      24.5,
      { align: "right" }
    );
  }

  // ── 8. Certificate title ──────────────────────────────────────────────────
  const certTitle = getCertificateTitle(request.certificateType);
  doc.setFont("times", "bold");
  doc.setFontSize(24);
  doc.setTextColor(20, 90, 60);
  doc.text(certTitle.toUpperCase(), MID_X, 50, { align: "center" });

  // Ornamental rule under title
  doc.setLineWidth(0.4);
  doc.setDrawColor(180, 130, 30);
  doc.line(60, 53, PAGE_W - 60, 53);

  // ── 9. Body text ──────────────────────────────────────────────────────────
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(80, 80, 80);
  doc.text("This certificate is proudly presented to", MID_X, 62, { align: "center" });

  // Recipient name — large, emerald
  doc.setFont("times", "bolditalic");
  doc.setFontSize(28);
  doc.setTextColor(20, 90, 60);
  doc.text(request.userName, MID_X, 76, { align: "center" });

  // Underline under name
  const nameWidth = doc.getTextWidth(request.userName);
  doc.setLineWidth(0.5);
  doc.setDrawColor(180, 130, 30);
  const nameLineStart = MID_X - nameWidth / 2;
  doc.line(nameLineStart, 78, nameLineStart + nameWidth, 78);

  // Role + Programme line
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(60, 60, 60);
  doc.text(
    `for their contribution as ${request.role} in the "${request.programName}" programme`,
    MID_X, 87, { align: "center" }
  );

  // Duration
  doc.setFont("helvetica", "italic");
  doc.setFontSize(9.5);
  doc.setTextColor(80, 80, 80);
  doc.text(
    `Duration: ${formatDuration(request.durationStart, request.durationEnd)}`,
    MID_X, 94, { align: "center" }
  );

  // Description — wrapped, italic
  if (request.description) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8.5);
    doc.setTextColor(90, 90, 90);
    const descLines = wrapText(doc, `"${request.description}"`, 200);
    // Only render up to 3 lines to avoid overflow
    const rendered = descLines.slice(0, 3);
    if (descLines.length > 3) rendered[2] = rendered[2].replace(/.$/, "…");
    doc.text(rendered, MID_X, 102, { align: "center" });
  }

  // ── 10. Bottom section (three-column: signatory | seal | date/place) ──────
  const BOTTOM_Y = 158; // top of the bottom section

  // Left column — Signatory
  const signatoryName =
    request.signatoryName || ngoConfig.defaultSignatory.name;
  const signatoryDesignation =
    request.signatoryDesignation || ngoConfig.defaultSignatory.designation;
  const SIG_MID = 65;

  // Signature image (Sign.jpeg) above signatory line
  if (signResult) {
    const SIG_IMG_W = 30;
    const SIG_IMG_H = 15;
    doc.addImage(
      signResult.dataUrl,
      signResult.format,
      SIG_MID - SIG_IMG_W / 2,
      BOTTOM_Y - 16,
      SIG_IMG_W,
      SIG_IMG_H
    );
  }

  // Signatory line
  doc.setLineWidth(0.4);
  doc.setDrawColor(60, 60, 60);
  doc.line(SIG_MID - 28, BOTTOM_Y, SIG_MID + 28, BOTTOM_Y);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(30, 30, 30);
  doc.text(signatoryName, SIG_MID, BOTTOM_Y + 5, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(80, 80, 80);
  doc.text(signatoryDesignation, SIG_MID, BOTTOM_Y + 10, { align: "center" });
  doc.text("Authorized Signatory", SIG_MID, BOTTOM_Y + 15, { align: "center" });
  doc.text(ngoConfig.name, SIG_MID, BOTTOM_Y + 20, { align: "center" });

  // Center column — Seal
  const SEAL_MID = MID_X;
  const SEAL_SIZE = 32;
  const SEAL_Y = BOTTOM_Y - 14;

  if (sealResult) {
    doc.addImage(
      sealResult.dataUrl,
      sealResult.format,
      SEAL_MID - SEAL_SIZE / 2,
      SEAL_Y,
      SEAL_SIZE,
      SEAL_SIZE
    );
  } else {
    // Placeholder circle for seal
    doc.setLineWidth(0.5);
    doc.setDrawColor(180, 130, 30);
    doc.circle(SEAL_MID, SEAL_Y + SEAL_SIZE / 2, SEAL_SIZE / 2);
    doc.setFontSize(6);
    doc.setTextColor(180, 130, 30);
    doc.text("OFFICIAL SEAL", SEAL_MID, SEAL_Y + SEAL_SIZE / 2, { align: "center" });
  }

  // Right column — Issue date & place
  const DATE_MID = PAGE_W - 65;
  const issuedDate = request.issuedAt ? formatDate(request.issuedAt) : formatDate(new Date());
  const placeOfIssue = request.placeOfIssue || ngoConfig.defaultPlaceOfIssue;

  doc.setLineWidth(0.4);
  doc.setDrawColor(60, 60, 60);
  doc.line(DATE_MID - 28, BOTTOM_Y, DATE_MID + 28, BOTTOM_Y);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(30, 30, 30);
  doc.text(issuedDate, DATE_MID, BOTTOM_Y + 5, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(80, 80, 80);
  doc.text("Date of Issue", DATE_MID, BOTTOM_Y + 10, { align: "center" });
  doc.text(`Place: ${placeOfIssue}`, DATE_MID, BOTTOM_Y + 16, { align: "center" });

  // ── 11. Footer strip ──────────────────────────────────────────────────────
  const FOOTER_Y = PAGE_H - 12;
  doc.setFillColor(20, 90, 60);
  doc.rect(11, FOOTER_Y - 3, PAGE_W - 22, 10, "F");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(200, 230, 210);

  const footerParts = [
    ngoConfig.address,
    ngoConfig.email,
    ngoConfig.phone,
  ].filter(Boolean);
  doc.text(footerParts.join("  •  "), MID_X, FOOTER_Y + 2, { align: "center" });

  // ── 12. Save (trigger download) ───────────────────────────────────────────
  const safeName = (request.userName || "Recipient").replace(/\s+/g, "_");
  const safeType = (request.certificateType || "certificate").replace(/\s+/g, "_");
  doc.save(`${safeName}_${safeType}_Certificate.pdf`);
};
