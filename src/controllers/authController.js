const jwt = require('jsonwebtoken');
const User = require('../models/User.model');

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || 'secret',
    { expiresIn: '30d' }
  );
}

async function register(req, res, next) {
  try {
    const { first_name, phone, password, chat_id, shopAddress, adminCode } = req.body;
    if (!first_name || !phone || !password || !chat_id) {
      return res.status(400).json({ message: 'Barcha maydonlar to\'ldirilishi kerak' });
    }

    const existing = await User.findOne({ phone });
    if (existing) {
      return res.status(409).json({ message: 'Bu telefon raqam allaqachon ro\'yhatdan o\'tgan' });
    }

    let role = 'user';
    const adminExists = await User.exists({ role: 'admin' });
    if (!adminExists) {
      role = 'admin';
    } else if (adminCode && adminCode === process.env.ADMIN_CODE) {
      role = 'admin';
    }

    const isApproved = role === 'admin';

    const user = await User.create({
      first_name,
      phone,
      password,
      chat_id,
      shopAddress,
      role,
      isApproved,
    });

    const userPayload = {
      id: user._id,
      first_name: user.first_name,
      phone: user.phone,
      role: user.role,
      shopAddress: user.shopAddress,
      chat_id: user.chat_id,
      isApproved: user.isApproved,
    };

    if (!isApproved) {
      return res.status(201).json({
        message: 'Ro\'yxatdan o\'tdingiz. Admin tasdiqlaguncha kuting.',
        user: userPayload,
      });
    }

    const token = signToken(user);
    res.status(201).json({ user: userPayload, token });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { phone, password } = req.body;
    if (!phone || !password) {
      return res.status(400).json({ message: 'Telefon va parol kerak' });
    }

    const user = await User.findOne({ phone }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Telefon yoki parol noto\'g\'ri' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Telefon yoki parol noto\'g\'ri' });
    }

    if (user.role !== 'admin' && !user.isApproved) {
      return res.status(403).json({
        message: 'Hisobingiz admin tomonidan hali tasdiqlanmagan',
        code: 'NOT_APPROVED',
      });
    }

    const token = signToken(user);
    res.json({
      user: {
        id: user._id,
        first_name: user.first_name,
        phone: user.phone,
        role: user.role,
        shopAddress: user.shopAddress,
        chat_id: user.chat_id,
        isApproved: user.isApproved,
      },
      token,
    });
  } catch (error) {
    next(error);
  }
}

async function getProfile(req, res) {
  if (!req.user) {
    return res.status(401).json({ message: 'Foydalanuvchi topilmadi' });
  }

  res.json({
    id: req.user._id,
    first_name: req.user.first_name,
    phone: req.user.phone,
    role: req.user.role,
    shopAddress: req.user.shopAddress,
    chat_id: req.user.chat_id,
    isApproved: req.user.isApproved,
  });
}

async function updateProfile(req, res, next) {
  try {
    const updates = {};
    const allowed = ['first_name', 'shopAddress', 'chat_id', 'password'];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
    }

    Object.assign(user, updates);
    await user.save();

    res.json({
      id: user._id,
      first_name: user.first_name,
      phone: user.phone,
      role: user.role,
      shopAddress: user.shopAddress,
      chat_id: user.chat_id,
      isApproved: user.isApproved,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { register, login, getProfile, updateProfile };
