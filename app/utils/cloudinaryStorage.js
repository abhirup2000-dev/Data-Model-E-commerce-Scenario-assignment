const multer = require("multer");
const cloudinary = require("../config/cloudinary");
const { CloudinaryStorage } = require("multer-storage-cloudinary");

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "Blogs",
    allowed_formats: ["jpeg", "jpg", "png", "gif", "avif"],
  },
});

const upload = multer({ storage: storage });

module.exports = upload;
