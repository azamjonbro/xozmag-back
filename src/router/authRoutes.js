const express = require('express');
const { register, login, telegramLogin, getProfile, updateProfile } = require('../controllers/authController');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/telegram', telegramLogin);
router.get('/me', authMiddleware, getProfile);
router.patch('/me', authMiddleware, updateProfile);

module.exports = router;
