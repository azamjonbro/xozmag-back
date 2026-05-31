const multer = require('multer');
const path = require('path');
const fs = require('fs');

const MAX_IMAGE_SIZE_MB = 5;
const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function makeStorage(subdir) {
  const uploadDir = path.join(process.cwd(), 'uploads', subdir);
  ensureDir(uploadDir);
  return multer.diskStorage({
    destination(_req, _file, cb) {
      cb(null, uploadDir);
    },
    filename(_req, file, cb) {
      const timestamp = Date.now();
      const ext = path.extname(file.originalname).toLowerCase();
      const name = file.originalname
        .replace(ext, '')
        .replace(/[^a-zA-Z0-9-_]/g, '-')
        .slice(0, 50);
      cb(null, `${name}-${timestamp}${ext}`);
    },
  });
}

function fileFilter(_req, file, cb) {
  const allowed = /jpeg|jpg|png|webp/;
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.test(ext)) return cb(null, true);
  cb(new Error(`Faqat rasm fayllarini yuklashingiz mumkin (jpg, jpeg, png, webp). Maksimal hajm: ${MAX_IMAGE_SIZE_MB} MB.`));
}

function createUploader(subdir) {
  return multer({
    storage: makeStorage(subdir),
    fileFilter,
    limits: {
      fileSize: MAX_IMAGE_SIZE_BYTES,
      files: 1,
    },
  });
}

const uploadProductImages = createUploader('products');
const uploadCategoryImage = createUploader('categories');

function wrapMulter(middleware) {
  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            message: `Rasm hajmi ${MAX_IMAGE_SIZE_MB} MB dan oshmasligi kerak`,
          });
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
          return res.status(400).json({ message: 'Faqat bitta rasm yuklash mumkin' });
        }
        return res.status(400).json({ message: err.message });
      }
      return res.status(400).json({ message: err.message || 'Rasm yuklanmadi' });
    });
  };
}

module.exports = {
  MAX_IMAGE_SIZE_MB,
  MAX_IMAGE_SIZE_BYTES,
  uploadProductImages,
  uploadCategoryImage,
  wrapMulter,
};
