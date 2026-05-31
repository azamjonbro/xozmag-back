const jwt = require('jsonwebtoken');
const User = require('../models/User.model');

async function optionalAuthMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];
  if (!token) return next();

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const user = await User.findById(payload.id);
    if (user) req.user = user;
  } catch {
    // token yaroqsiz — mehmon sifatida davom etadi
  }

  next();
}

module.exports = optionalAuthMiddleware;
