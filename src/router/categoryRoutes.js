const express = require('express');
const { createCategory, getCategories, getCategoryById } = require('../controllers/categoryController');
const authMiddleware = require('../middlewares/authMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');

const router = express.Router();

router.post('/', authMiddleware, adminMiddleware, createCategory);
router.get('/', getCategories);
router.get('/:id', getCategoryById);

module.exports = router;
