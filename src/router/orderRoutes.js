const express = require('express');
const {
  createOrder,
  getUserOrders,
  getAdminOrders,
  getOrderById,
  updateOrderStatus,
  getOrderHistory,
} = require('../controllers/orderController');
const authMiddleware = require('../middlewares/authMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');
const approvedMiddleware = require('../middlewares/approvedMiddleware');

const router = express.Router();

router.post('/', authMiddleware, approvedMiddleware, createOrder);
router.get('/me', authMiddleware, getUserOrders);
router.get('/admin', authMiddleware, adminMiddleware, getAdminOrders);
router.get('/:id', authMiddleware, getOrderById);
router.patch('/:id/status', authMiddleware, adminMiddleware, updateOrderStatus);
router.get('/:id/history', authMiddleware, getOrderHistory);

module.exports = router;
