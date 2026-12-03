import multer from "multer";
import path from "path";

const storage = multer.memoryStorage();

const fileFilter = (
  req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) => {
  const allowedMimeTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
  ];

  const allowedExtensions = [".jpg", ".jpeg", ".png", ".webp"];

  const extension = path.extname(file.originalname).toLowerCase();

  const validMimeType = allowedMimeTypes.includes(file.mimetype);

  const validExtension = allowedExtensions.includes(extension);

  // Terima MIME gambar yang sesuai,
  // atau application/octet-stream dari Flutter
  // jika ekstensi filenya termasuk format yang diizinkan.
  if (
    validMimeType ||
    (file.mimetype === "application/octet-stream" && validExtension)
  ) {
    cb(null, true);
  } else {
    cb(new Error("Format gambar harus JPG, JPEG, PNG, atau WEBP"));
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

export default upload;
