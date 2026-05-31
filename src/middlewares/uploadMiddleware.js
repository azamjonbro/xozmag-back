const multer = require('multer');
const path = require('path');
const fs = require('fs');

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
  cb(new Error('Faqat rasm fayllarini yuklashingiz mumkin (jpg, jpeg, png, webp).'));
}

const uploadProductImages = multer({
  storage: makeStorage('products'),
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

const uploadCategoryImage = multer({
  storage: makeStorage('categories'),
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

module.exports = { uploadProductImages, uploadCategoryImage };
