const nodemailer = require("nodemailer");
const env = require("../config/env");
const {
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
} = require("./emailTemplates");
const { signUnsubscribeEmail } = require("../utils/unsubscribeToken");

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: env.email.user,
    pass: env.email.pass,
  },
});

async function verifyMailer() {
  if (process.env.NODE_ENV === "test") return;
  if (env.email.brevoApiKey) {
    console.log("Mailer configured via Brevo HTTP API");
    return;
  }
  try {
    await transporter.verify();
    console.log("SMTP mailer verified");
  } catch (err) {
    console.error("ERROR: SMTP mailer startup verification failed:", err.message);
  }
}

void verifyMailer();

function parseSender(fromStr) {
  if (typeof fromStr === "string") {
    const match = fromStr.match(/^"?([^"<]*)"?\s*<([^>]+)>$/);
    if (match) {
      return {
        name: match[1].trim() || "ARV Foundation",
        email: match[2].trim(),
      };
    }
  }
  return { name: "ARV Foundation", email: env.email.user };
}

async function sendViaBrevo(mailOptions) {
  const sender = parseSender(mailOptions.from);
  const toList = Array.isArray(mailOptions.to)
    ? mailOptions.to.map((email) => ({ email }))
    : [{ email: mailOptions.to }];

  const response = await fetch(BREVO_API_URL, {
    method: "POST",
    headers: {
      "api-key": env.email.brevoApiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender,
      to: toList,
      subject: mailOptions.subject,
      htmlContent: mailOptions.html,
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`Brevo API error (${response.status}): ${text || response.statusText}`);
  }
}

async function sendMailSafe(mailOptions) {
  try {
    if (env.email.brevoApiKey) {
      await sendViaBrevo(mailOptions);
    } else {
      await transporter.sendMail(mailOptions);
    }
    return { ok: true };
  } catch (err) {
    console.warn("Mail dispatch failed:", err.message);
    return { ok: false, error: err.message || "Mail dispatch failed" };
  }
}

async function trackDelivery(model, docId, sendPromise) {
  try {
    const resOrList = await sendPromise;
    const results = Array.isArray(resOrList) ? resOrList : [resOrList];
    const errors = results.filter((r) => !r.ok).map((r) => r.error).filter(Boolean);

    if (model && docId) {
      await model.findByIdAndUpdate(docId, {
        emailStatus: errors.length > 0 ? "failed" : "sent",
        emailError: errors.length > 0 ? errors.join("; ").slice(0, 500) : null,
      });
    }
    return results;
  } catch (err) {
    if (model && docId) {
      await model
        .findByIdAndUpdate(docId, {
          emailStatus: "failed",
          emailError: String(err?.message || "Mail delivery failed").slice(0, 500),
        })
        .catch(() => {});
    }
    return [{ ok: false, error: err?.message || "Mail delivery failed" }];
  }
}

function sendContactConfirmation({ name, email, docId, model }) {
  const { subject, html } = contactConfirmationTemplate({ name });
  return trackDelivery(
    model,
    docId,
    sendMailSafe({
      from: `"ARV Foundation" <${env.email.user}>`,
      to: email,
      subject,
      html,
    })
  );
}

function sendContributionEmails({ name, email, phone, message, types, docId, model }) {
  const adminTpl = contributionAdminTemplate({ name, email, phone, message, types });
  const donorTpl = contributionDonorTemplate({ name, message, types });
  return trackDelivery(
    model,
    docId,
    Promise.all([
      sendMailSafe({
        from: `"ARV System" <${env.email.user}>`,
        to: env.email.adminEmail,
        subject: adminTpl.subject,
        html: adminTpl.html,
      }),
      sendMailSafe({
        from: `"ARV Foundation" <${env.email.user}>`,
        to: email,
        subject: donorTpl.subject,
        html: donorTpl.html,
      }),
    ])
  );
}

function sendVolunteerEmails({ name, email, message, docId, model }) {
  const adminTpl = volunteerAdminTemplate({ name, email, message });
  const welcomeTpl = volunteerWelcomeTemplate({ name, message });
  return trackDelivery(
    model,
    docId,
    Promise.all([
      sendMailSafe({
        from: `"ARV Volunteer Hub" <${env.email.user}>`,
        to: env.email.adminEmail,
        subject: adminTpl.subject,
        html: adminTpl.html,
      }),
      sendMailSafe({
        from: `"ARV Foundation" <${env.email.user}>`,
        to: email,
        subject: welcomeTpl.subject,
        html: welcomeTpl.html,
      }),
    ])
  );
}

function sendInternshipEmails({ fullName, email, hasResume, docId, model }) {
  const primaryFrontend = (env.frontendUrls[0] || "").replace(/\/+$/, "");
  const adminUrl = `${primaryFrontend}/admin/internships`;
  const applicantTpl = internshipApplicantTemplate({ fullName, hasResume });
  const adminTpl = internshipAdminTemplate({ fullName, email, hasResume, adminUrl });
  return trackDelivery(
    model,
    docId,
    Promise.all([
      sendMailSafe({
        from: `"ARV Foundation" <${env.email.user}>`,
        to: email,
        subject: applicantTpl.subject,
        html: applicantTpl.html,
      }),
      sendMailSafe({
        from: `"ARV Foundation" <${env.email.user}>`,
        to: env.email.adminEmail,
        subject: adminTpl.subject,
        html: adminTpl.html,
      }),
    ])
  );
}

function sendPartnershipNotification({ docId, model, ...proposal }) {
  const { subject, html } = partnershipAdminTemplate(proposal);
  return trackDelivery(
    model,
    docId,
    sendMailSafe({
      from: `"ARV Foundation" <${env.email.user}>`,
      to: env.email.adminEmail,
      subject,
      html,
    })
  );
}

function sendNewsletterEmail({ to, subject, bodyText }) {
  const token = signUnsubscribeEmail(to);
  const unsubscribeUrl = `${env.apiPublicUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;
  const tpl = newsletterTemplate({ subject, bodyText, unsubscribeUrl });
  return sendMailSafe({
    from: `"ARV Foundation" <${env.email.user}>`,
    to,
    subject: tpl.subject,
    html: tpl.html,
  });
}

function sendPasswordResetEmail({ to, name, resetUrl, minutes }) {
  const tpl = passwordResetTemplate({ name, resetUrl, minutes });
  return sendMailSafe({
    from: `"ARV Foundation" <${env.email.user}>`,
    to,
    subject: tpl.subject,
    html: tpl.html,
  });
}

function sendPasswordChangedEmail({ to, name }) {
  const when = new Date().toUTCString();
  const tpl = passwordChangedTemplate({
    name,
    when,
    contactEmail: env.email.adminEmail || "arvcreation@gmail.com",
  });
  return sendMailSafe({
    from: `"ARV Foundation" <${env.email.user}>`,
    to,
    subject: tpl.subject,
    html: tpl.html,
  });
}

module.exports = {
  transporter,
  verifyMailer,
  escapeHtml,
  sendMailSafe,
  sendContactConfirmation,
  sendContributionEmails,
  sendVolunteerEmails,
  sendInternshipEmails,
  sendPartnershipNotification,
  sendNewsletterEmail,
  sendPasswordResetEmail,
  sendPasswordChangedEmail,
};
