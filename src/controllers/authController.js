const jwt = require('jsonwebtoken');
const User = require('../models/User.model');
const { parseInitData } = require('../utils/telegramWebApp');

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || 'secret',
    { expiresIn: '30d' }
  );
}

function userPayload(user) {
  return {
    id: user._id,
    first_name: user.first_name,
    phone: user.phone,
    role: user.role,
    shopAddress: user.shopAddress,
    isApproved: user.isApproved,
    customerType: user.customerType,
    location: user.location,
  };
}

async function linkTelegramAccount(user, tgUser) {
  if (!tgUser?.id) return;
  const taken = await User.findOne({ telegramId: tgUser.id, _id: { $ne: user._id } });
  if (taken) return;
  user.telegramId = tgUser.id;
  if (tgUser.username) user.telegramUsername = tgUser.username;
}

async function register(req, res, next) {
  try {
    const {
      first_name,
      phone,
      password,
      shopAddress,
      address,
      latitude,
      longitude,
      adminCode,
      initData,
    } = req.body;
    if (!first_name || !phone || !password) {
      return res.status(400).json({ message: 'Ism, telefon va parol kerak' });
    }

    const lat = latitude !== undefined && latitude !== '' ? Number(latitude) : null;
    const lng = longitude !== undefined && longitude !== '' ? Number(longitude) : null;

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

    if (role === 'user' && (lat == null || lng == null || Number.isNaN(lat) || Number.isNaN(lng))) {
      return res.status(400).json({ message: 'Do\'kon joylashuvini xaritada belgilang' });
    }

    const locAddress = address || shopAddress || '';
    const userData = {
      first_name,
      phone,
      password,
      shopAddress: locAddress || undefined,
      role,
      isApproved,
    };

    if (lat != null && lng != null) {
      userData.location = {
        latitude: lat,
        longitude: lng,
        address: locAddress,
        updatedAt: new Date(),
      };
    }

    const user = await User.create(userData);

    const parsed = initData ? parseInitData(initData) : null;
    if (parsed?.user) {
      await linkTelegramAccount(user, parsed.user);
      await user.save();
    }

    const payload = userPayload(user);

    if (!isApproved) {
      return res.status(201).json({
        message: 'Ro\'yxatdan o\'tdingiz. Admin tasdiqlaguncha kuting.',
        user: payload,
      });
    }

    const token = signToken(user);
    res.status(201).json({ user: payload, token });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { phone, password, initData } = req.body;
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

    const parsed = initData ? parseInitData(initData) : null;
    if (parsed?.user) {
      await linkTelegramAccount(user, parsed.user);
      await user.save();
    }

    if (user.role !== 'admin' && !user.isApproved) {
      return res.status(403).json({
        message: 'Hisobingiz admin tomonidan hali tasdiqlanmagan',
        code: 'NOT_APPROVED',
      });
    }

    const token = signToken(user);
    res.json({ user: userPayload(user), token });
  } catch (error) {
    next(error);
  }
}

async function telegramLogin(req, res) {
  try {
    const { initData } = req.body;
    const parsed = parseInitData(initData);
    if (!parsed?.user?.id) {
      return res.status(401).json({ message: 'Telegram ma\'lumoti noto\'g\'ri' });
    }

    const tg = parsed.user;
    let user = await User.findOne({ telegramId: tg.id });

    if (!user) {
      return res.json({
        needRegister: true,
        telegram: {
          id: tg.id,
          first_name: tg.first_name,
          username: tg.username,
        },
      });
    }

    if (tg.username && user.telegramUsername !== tg.username) {
      user.telegramUsername = tg.username;
      await user.save();
    }

    const payload = userPayload(user);

    if (user.role !== 'admin' && !user.isApproved) {
      return res.json({
        needRegister: false,
        user: payload,
        code: 'NOT_APPROVED',
        message: 'Hisobingiz admin tomonidan hali tasdiqlanmagan',
      });
    }

    const token = signToken(user);
    res.json({ user: payload, token });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Telegram kirish xatoligi' });
  }
}

async function getProfile(req, res) {
  if (!req.user) {
    return res.status(401).json({ message: 'Foydalanuvchi topilmadi' });
  }
  res.json(userPayload(req.user));
}

async function updateProfile(req, res, next) {
  try {
    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
    }

    const allowed = ['first_name', 'shopAddress', 'password'];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) user[field] = req.body[field];
    });

    if (req.body.latitude !== undefined && req.body.longitude !== undefined) {
      user.location = {
        latitude: Number(req.body.latitude),
        longitude: Number(req.body.longitude),
        address: req.body.address || req.body.shopAddress || user.location?.address || '',
        updatedAt: new Date(),
      };
    } else if (req.body.address !== undefined) {
      user.location = {
        ...(user.location || {}),
        address: req.body.address,
        updatedAt: new Date(),
      };
    }

    await user.save();
    res.json(userPayload(user));
  } catch (error) {
    next(error);
  }
}

module.exports = { register, login, telegramLogin, getProfile, updateProfile };
