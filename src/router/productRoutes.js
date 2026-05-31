const express = require('express');
const {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  restoreProduct,
} = require('../controllers/productController');
const authMiddleware = require('../middlewares/authMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');
const optionalAuthMiddleware = require('../middlewares/optionalAuthMiddleware');
const { uploadProductImages, wrapMulter } = require('../middlewares/uploadMiddleware');

const router = express.Router();

const productUpload = wrapMulter(
  uploadProductImages.fields([
    { name: 'image', maxCount: 1 },
    { name: 'images', maxCount: 1 },
  ])
);

router.post('/', authMiddleware, adminMiddleware, productUpload, createProduct);
router.get('/', optionalAuthMiddleware, getProducts);
router.get('/:id', optionalAuthMiddleware, getProductById);
router.patch('/:id/restore', authMiddleware, adminMiddleware, restoreProduct);
router.patch('/:id', authMiddleware, adminMiddleware, productUpload, updateProduct);
router.delete('/:id', authMiddleware, adminMiddleware, deleteProduct);

module.exports = router;
