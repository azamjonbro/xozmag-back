const express = require('express');
const {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const authMiddleware = require('../middlewares/authMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');
const { uploadProductImages } = require('../middlewares/uploadMiddleware');

const router = express.Router();

router.post('/', authMiddleware, adminMiddleware, uploadProductImages.fields([{ name: 'images', maxCount: 10 }]), createProduct);
router.get('/', getProducts);
router.get('/:id', getProductById);
router.patch('/:id', authMiddleware, adminMiddleware, uploadProductImages.fields([{ name: 'images', maxCount: 10 }]), updateProduct);
router.delete('/:id', authMiddleware, adminMiddleware, deleteProduct);

module.exports = router;
