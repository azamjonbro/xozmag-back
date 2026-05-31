const express = require('express');
const {
  getStats,
  getUsers,
  getUserLocations,
  getUserById,
  approveUser,
  updateUser,
  rejectUser,
  getUserOrders,
} = require('../controllers/adminController');
const authMiddleware = require('../middlewares/authMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');

const router = express.Router();

router.use(authMiddleware, adminMiddleware);

router.get('/stats', getStats);
router.get('/users', getUsers);
router.get('/users/locations/map', getUserLocations);
router.get('/users/:id', getUserById);
router.get('/users/:id/orders', getUserOrders);
router.patch('/users/:id/approve', approveUser);
router.patch('/users/:id', updateUser);
router.patch('/users/:id/reject', rejectUser);

module.exports = router;
