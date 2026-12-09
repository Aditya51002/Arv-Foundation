const Contact = require("../models/Contact");
const asyncHandler = require("../utils/asyncHandler");
const { sendContactConfirmation } = require("../services/mailer");

exports.createContact = asyncHandler(async (req, res) => {
  const { name, email, phone, message } = req.body;

  if (!name || !email || !message) {
    return res.status(400).json({
      success: false,
      message: "Name, email and message are required",
    });
  }

  const contact = await Contact.create({
    name,
    email,
    phone,
    message,
    consentAt: new Date(),
  });

  res.status(201).json({
    success: true,
    message: "Message sent successfully",
    data: contact,
  });

  // Fire & forget after sending HTTP response
  void sendContactConfirmation({ name, email, docId: contact._id, model: Contact });
});
