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
const { uploadProductImages } = require('../middlewares/uploadMiddleware');

const router = express.Router();

router.post('/', authMiddleware, adminMiddleware, uploadProductImages.fields([{ name: 'image', maxCount: 1 }, { name: 'images', maxCount: 1 }]), createProduct);
router.get('/', optionalAuthMiddleware, getProducts);
router.get('/:id', optionalAuthMiddleware, getProductById);
router.patch('/:id/restore', authMiddleware, adminMiddleware, restoreProduct);
router.patch('/:id', authMiddleware, adminMiddleware, uploadProductImages.fields([{ name: 'image', maxCount: 1 }, { name: 'images', maxCount: 1 }]), updateProduct);
router.delete('/:id', authMiddleware, adminMiddleware, deleteProduct);

module.exports = router;
