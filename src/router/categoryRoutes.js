const express = require('express');
const {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const authMiddleware = require('../middlewares/authMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');
const { uploadCategoryImage, wrapMulter } = require('../middlewares/uploadMiddleware');

const router = express.Router();

const categoryUpload = wrapMulter(uploadCategoryImage.single('image'));

router.get('/', getCategories);
router.get('/:id', getCategoryById);
router.post('/', authMiddleware, adminMiddleware, categoryUpload, createCategory);
router.patch('/:id', authMiddleware, adminMiddleware, categoryUpload, updateCategory);
router.delete('/:id', authMiddleware, adminMiddleware, deleteCategory);

module.exports = router;
