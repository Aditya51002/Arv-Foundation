/**
 * Escapes HTML special characters to prevent HTML injection in email bodies.
 */
function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Strips CR/LF characters to prevent email header injection in subjects.
 */
function sanitizeSubject(value) {
  return String(value || "").replace(/[\r\n]+/g, " ").trim();
}

function contactConfirmationTemplate({ name }) {
  const safeName = escapeHtml(name);
  return {
    subject: "Thank You for Reaching Out!",
    html: `<div style="font-family: sans-serif; color: #333;">
      <h3>Hi ${safeName},</h3>
      <p>We have received your message. Our team will read it and get back to you shortly.</p>
      <p>Thank you for supporting our mission.</p>
      <br/><b>ARV Foundation Team</b>
    </div>`,
  };
}

function contributionAdminTemplate({ name, email, phone, message, types }) {
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safePhone = escapeHtml(phone);
  const safeMessage = escapeHtml(message);
  const safeTypes = Array.isArray(types) ? types.map((t) => escapeHtml(t)) : [];
  const firstType = sanitizeSubject(types?.[0] || "Contribution");

  const badges = safeTypes
    .map(
      (t) =>
        `<span style="background: #fef3c7; color: #92400e; padding: 2px 8px; border-radius: 4px; font-size: 11px; margin-right: 5px; border: 1px solid #fde68a;">${t}</span>`
    )
    .join("");

  return {
    subject: sanitizeSubject(`New Inquiry: ${name} is interested in ${firstType}`),
    html: `
      <div style="font-family: sans-serif; max-width: 600px; color: #333; border: 1px solid #eee; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #f59e0b; padding: 20px; text-align: center;">
          <h1 style="margin: 0; color: #fff; font-size: 24px;">New Contribution Alert</h1>
        </div>
        <div style="padding: 20px; line-height: 1.6;">
          <p>Hello Admin,</p>
          <p>A new visitor has expressed interest in supporting <strong>ARV Foundation</strong>. Here are the details:</p>

          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <tr>
              <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; width: 30%;">Name:</td>
              <td style="padding: 10px; border-bottom: 1px solid #eee;">${safeName}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Phone:</td>
              <td style="padding: 10px; border-bottom: 1px solid #eee;"><a href="tel:${safePhone}">${safePhone}</a></td>
            </tr>
            <tr>
              <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Email:</td>
              <td style="padding: 10px; border-bottom: 1px solid #eee;">${safeEmail}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Interest:</td>
              <td style="padding: 10px; border-bottom: 1px solid #eee;">${badges}</td>
            </tr>
          </table>

          <div style="background: #f9fafb; padding: 15px; border-radius: 8px; border-left: 4px solid #f59e0b;">
            <strong>Message from User:</strong><br/>
            <em style="color: #555;">"${safeMessage}"</em>
          </div>

          <p style="margin-top: 25px; text-align: center;">
            <a href="mailto:${safeEmail}" style="background-color: #f59e0b; color: white; padding: 12px 25px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Reply to Donor</a>
          </p>
        </div>
      </div>
    `,
  };
}

function contributionDonorTemplate({ name, message, types }) {
  const safeName = escapeHtml(name);
  const safeMessage = escapeHtml(message);
  const safeTypesList = Array.isArray(types)
    ? types.map((t) => escapeHtml(t)).join(", ")
    : "";

  return {
    subject: sanitizeSubject(`Thank you for reaching out to ARV Foundation, ${name}!`),
    html: `
      <div style="font-family: sans-serif; max-width: 600px; color: #333; line-height: 1.6; border: 1px solid #fde68a; border-radius: 12px; padding: 25px;">
        <h2 style="color: #f59e0b;">Namaste ${safeName},</h2>
        <p>Thank you so much for your interest in contributing to the <strong>ARV Foundation</strong>. We have received your inquiry regarding <strong>${safeTypesList}</strong>.</p>

        <p>Our team is currently reviewing your message, and one of our coordinators will get in touch with you via phone or email within the next 24-48 hours to discuss how we can work together.</p>

        <div style="padding: 20px; background-color: #fffbeb; border-radius: 10px; border: 1px dashed #f59e0b; margin: 20px 0;">
          <h4 style="margin-top: 0; color: #92400e;">Your Message to Us:</h4>
          <p style="font-size: 14px; margin-bottom: 0; color: #78350f;">"${safeMessage}"</p>
        </div>

        <p>Every small effort makes a huge difference in the lives of the children and families we support. We are excited to have you as part of our journey.</p>

        <p>Warm regards,<br/>
        <strong>The ARV Foundation Team</strong><br/>
        <span style="font-size: 12px; color: #666;">Helping Hands, Changing Lives.</span></p>

        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="font-size: 11px; color: #999; text-align: center;">
          Follow our journey on social media to see the impact of your support.
        </p>
      </div>
    `,
  };
}

function volunteerAdminTemplate({ name, email, message }) {
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const hasMessage = Boolean(message && String(message).trim());
  const safeMessage = hasMessage ? escapeHtml(message) : "No message provided";

  return {
    subject: sanitizeSubject(`New Volunteer: ${name}`),
    html: `
      <div style="font-family: sans-serif; max-width: 600px; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #10b981; padding: 20px; text-align: center;">
          <h1 style="margin: 0; color: #fff; font-size: 22px;">New Volunteer Inquiry</h1>
        </div>
        <div style="padding: 20px; color: #334155;">
          <p>Hello Admin,</p>
          <p>Someone wants to join the mission! Here are their details:</p>
          <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <p style="margin: 5px 0;"><strong>Name:</strong> ${safeName}</p>
            <p style="margin: 5px 0;"><strong>Email:</strong> <a href="mailto:${safeEmail}">${safeEmail}</a></p>
          </div>
          <p><strong>Their Note:</strong></p>
          <div style="padding: 15px; border-left: 4px solid #10b981; background: #f0fdf4; font-style: italic;">
            "${safeMessage}"
          </div>
          <p style="margin-top: 20px; text-align: center;">
            <a href="mailto:${safeEmail}" style="background: #10b981; color: #fff; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold;">Contact Volunteer</a>
          </p>
        </div>
      </div>
    `,
  };
}

function volunteerWelcomeTemplate({ name, message }) {
  const safeName = escapeHtml(name);
  const hasMessage = Boolean(message && String(message).trim());
  const messageSection = hasMessage
    ? `<p>We have received your message regarding: <em>"${escapeHtml(message)}"</em></p>`
    : "<p>We have received your volunteer interest submission.</p>";

  return {
    subject: sanitizeSubject(`Welcome to the ARV Family, ${name}!`),
    html: `
      <div style="font-family: sans-serif; max-width: 600px; color: #334155; line-height: 1.6; border: 1px solid #fde68a; border-radius: 12px; padding: 25px;">
        <h2 style="color: #10b981;">Namaste ${safeName},</h2>
        <p>Thank you for your interest in volunteering with <strong>ARV Foundation</strong>. It&rsquo;s people like you who help us bring real change to the community.</p>

        ${messageSection}

        <p>Our volunteer coordinator will review your application and reach out to you within 48 hours to discuss upcoming drives and orientation.</p>

        <div style="margin: 20px 0; padding: 15px; background: #f0fdf4; border-radius: 10px; text-align: center;">
          <p style="margin: 0; font-weight: bold; color: #065f46;">"Small acts, when multiplied by millions of people, can transform the world."</p>
        </div>

        <p>We are excited to work with you!</p>

        <p>Warm regards,<br/>
        <strong>The ARV Foundation Team</strong></p>
      </div>
    `,
  };
}

function internshipApplicantTemplate({ fullName, hasResume }) {
  const safeName = escapeHtml(fullName);
  const resumeText = hasResume
    ? " We have received your resume and our team will review your application soon."
    : " Our team will review your application soon.";

  return {
    subject: "Application Received - ARV Foundation",
    html: `<p>Hi ${safeName}, we have received your application.${resumeText}</p>`,
  };
}

function internshipAdminTemplate({ fullName, email, hasResume, adminUrl }) {
  const safeName = escapeHtml(fullName);
  const safeEmail = escapeHtml(email);
  const safeAdminUrl = escapeHtml(adminUrl || "/admin/internships");
  const resumeHtml = hasResume
    ? `Uploaded (private) — <a href="${safeAdminUrl}">Review in Admin Panel</a>`
    : `Not provided — <a href="${safeAdminUrl}">View in Admin Panel</a>`;

  return {
    subject: "New Internship Applicant!",
    html: `
      <h3>New Application Received</h3>
      <p><strong>Name:</strong> ${safeName}</p>
      <p><strong>Email:</strong> ${safeEmail}</p>
      <p><strong>Resume:</strong> ${resumeHtml}</p>
    `,
  };
}

function partnershipAdminTemplate({
  organizationName,
  contactName,
  email,
  phone,
  location,
  partnershipTypes,
  offerDetails,
  duration,
  capacity,
}) {
  const safeOrg = escapeHtml(organizationName);
  const safeContact = escapeHtml(contactName);
  const safeEmail = escapeHtml(email);
  const safePhone = escapeHtml(phone);
  const safeLocation = escapeHtml(location);
  const safeTypes = Array.isArray(partnershipTypes)
    ? partnershipTypes.map((t) => escapeHtml(t)).join(", ")
    : "";
  const safeOffer = escapeHtml(offerDetails);
  const safeDuration = duration ? escapeHtml(duration) : "Not specified";
  const safeCapacity = capacity ? escapeHtml(capacity) : "Not specified";

  return {
    subject: sanitizeSubject(`New Partnership Proposal: ${organizationName}`),
    html: `
      <div style="font-family: sans-serif; max-width: 600px; color: #333; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px;">
        <h2 style="margin-top: 0;">New Partnership Proposal</h2>
        <p><strong>Organization:</strong> ${safeOrg}</p>
        <p><strong>Contact Name:</strong> ${safeContact}</p>
        <p><strong>Email:</strong> <a href="mailto:${safeEmail}">${safeEmail}</a></p>
        <p><strong>Phone:</strong> ${safePhone}</p>
        <p><strong>Location:</strong> ${safeLocation}</p>
        <p><strong>Partnership Types:</strong> ${safeTypes}</p>
        <p><strong>Duration:</strong> ${safeDuration}</p>
        <p><strong>Capacity:</strong> ${safeCapacity}</p>
        <p><strong>Offer Details:</strong><br/>${safeOffer}</p>
      </div>
    `,
  };
}

function newsletterTemplate({ subject, bodyText, unsubscribeUrl }) {
  const safeSubject = sanitizeSubject(subject);
  const safeBody = escapeHtml(bodyText).replace(/\n/g, "<br/>");
  const safeUnsubscribeUrl = escapeHtml(unsubscribeUrl);

  return {
    subject: safeSubject,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; color: #333; line-height: 1.6; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
        <h2 style="margin-top: 0; color: #059669;">${escapeHtml(safeSubject)}</h2>
        <div>${safeBody}</div>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="font-size: 12px; color: #64748b; text-align: center;">
          You received this email because you subscribed to ARV Foundation updates.
          <a href="${safeUnsubscribeUrl}" style="color: #059669;">Unsubscribe</a>
        </p>
      </div>
    `,
  };
}

function passwordResetTemplate({ name, resetUrl, minutes }) {
  const safeName = escapeHtml(name || "there");
  const safeResetUrl = escapeHtml(resetUrl);
  const safeMinutes = escapeHtml(minutes);

  return {
    subject: "Reset your ARV Foundation password",
    html: `
      <div style="font-family: sans-serif; max-width: 600px; color: #334155; line-height: 1.6; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
        <h2 style="margin-top: 0; color: #065f46;">Password Reset Request</h2>
        <p>Hi ${safeName},</p>
        <p>We received a request to reset the password for your ARV Foundation account. Click the button below to choose a new password:</p>
        <p style="margin: 24px 0; text-align: center;">
          <a href="${safeResetUrl}" style="background-color: #d97706; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            Reset Password
          </a>
        </p>
        <p>This link is valid for <strong>${safeMinutes} minutes</strong>.</p>
        <p style="font-size: 13px; color: #64748b;">
          If you didn't ask for this, ignore this email. Your password won't change.
        </p>
      </div>
    `,
  };
}

function passwordChangedTemplate({ name, when, contactEmail = "arvcreation@gmail.com" }) {
  const safeName = escapeHtml(name || "there");
  const safeWhen = escapeHtml(when);
  const safeContactEmail = escapeHtml(contactEmail);

  return {
    subject: "Your ARV Foundation password was changed",
    html: `
      <div style="font-family: sans-serif; max-width: 600px; color: #334155; line-height: 1.6; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
        <h2 style="margin-top: 0; color: #065f46;">Password Updated</h2>
        <p>Hi ${safeName},</p>
        <p>Your ARV Foundation account password was changed on <strong>${safeWhen}</strong>.</p>
        <p style="font-size: 13px; color: #64748b;">
          If this wasn't you, reset your password now or contact
          <a href="mailto:${safeContactEmail}" style="color: #059669;">${safeContactEmail}</a>.
        </p>
      </div>
    `,
  };
}

module.exports = {
  escapeHtml,
  contactConfirmationTemplate,
  contributionAdminTemplate,
  contributionDonorTemplate,
  volunteerAdminTemplate,
  volunteerWelcomeTemplate,
  internshipApplicantTemplate,
  internshipAdminTemplate,
  partnershipAdminTemplate,
  newsletterTemplate,
  passwordResetTemplate,
  passwordChangedTemplate,
};
