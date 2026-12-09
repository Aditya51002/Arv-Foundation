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
} = require("./emailTemplates");
const { signUnsubscribeEmail } = require("../utils/unsubscribeToken");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: env.email.user,
    pass: env.email.pass,
  },
});

async function sendMailSafe(mailOptions) {
  try {
    await transporter.sendMail(mailOptions);
  } catch (err) {
    console.warn("Mail dispatch failed:", err.message);
  }
}

function sendContactConfirmation({ name, email }) {
  const { subject, html } = contactConfirmationTemplate({ name });
  return sendMailSafe({
    from: `"ARV Foundation" <${env.email.user}>`,
    to: email,
    subject,
    html,
  });
}

function sendContributionEmails({ name, email, phone, message, types }) {
  const adminTpl = contributionAdminTemplate({ name, email, phone, message, types });
  const donorTpl = contributionDonorTemplate({ name, message, types });
  return Promise.all([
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
  ]);
}

function sendVolunteerEmails({ name, email, message }) {
  const adminTpl = volunteerAdminTemplate({ name, email, message });
  const welcomeTpl = volunteerWelcomeTemplate({ name, message });
  return Promise.all([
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
  ]);
}

function sendInternshipEmails({ fullName, email, resumeUrl }) {
  const applicantTpl = internshipApplicantTemplate({ fullName, resumeUrl });
  const adminTpl = internshipAdminTemplate({ fullName, email, resumeUrl });
  return Promise.all([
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
  ]);
}

function sendPartnershipNotification(proposal) {
  const { subject, html } = partnershipAdminTemplate(proposal);
  return sendMailSafe({
    from: `"ARV Foundation" <${env.email.user}>`,
    to: env.email.adminEmail,
    subject,
    html,
  });
}

function sendNewsletterEmail({ to, subject, bodyText, baseUrl }) {
  const token = signUnsubscribeEmail(to);
  const origin = (baseUrl || env.frontendUrls[0] || "").replace(/\/+$/, "");
  const unsubscribeUrl = `${origin}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;
  const tpl = newsletterTemplate({ subject, bodyText, unsubscribeUrl });
  return sendMailSafe({
    from: `"ARV Foundation" <${env.email.user}>`,
    to,
    subject: tpl.subject,
    html: tpl.html,
  });
}

module.exports = {
  transporter,
  escapeHtml,
  sendMailSafe,
  sendContactConfirmation,
  sendContributionEmails,
  sendVolunteerEmails,
  sendInternshipEmails,
  sendPartnershipNotification,
  sendNewsletterEmail,
};
