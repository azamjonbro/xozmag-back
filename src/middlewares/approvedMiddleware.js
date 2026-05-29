function approvedMiddleware(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Avtorizatsiya kerak' });
  }
  if (req.user.role === 'admin') {
    return next();
  }
  if (!req.user.isApproved) {
    return res.status(403).json({
      message: 'Hisobingiz admin tomonidan hali tasdiqlanmagan',
      code: 'NOT_APPROVED',
    });
  }
  next();
}

module.exports = approvedMiddleware;
