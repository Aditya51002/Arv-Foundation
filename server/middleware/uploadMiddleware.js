const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const env = require("../config/env");

// Configuration
cloudinary.config({
  cloud_name: env.cloudinary.cloudName,
  api_key: env.cloudinary.apiKey,
  api_secret: env.cloudinary.apiSecret,
});

// Storage for Documents/PDFs (e.g. Resumes) — private authenticated assets
const resumeStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: `${env.cloudinary.folder}/resumes`,
    allowed_formats: ["pdf", "doc", "docx"],
    resource_type: "raw", // MUST be raw for PDFs
    type: "authenticated",
  },
});

// Storage for Standard Images (Gallery, Drives)
const imageStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: `${env.cloudinary.folder}/images`,
    allowed_formats: ["jpg", "jpeg", "png", "gif", "webp"],
    transformation: [{ width: 2000, crop: "limit" }],
  },
});

const uploadResume = multer({ 
  storage: resumeStorage,
  limits: { fileSize: 1 * 1024 * 1024 } // 1 MB limit
});

const uploadImage = multer({ 
  storage: imageStorage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5 MB limit
});

module.exports = {
  cloudinary,
  uploadResume,
  uploadImage,
};
