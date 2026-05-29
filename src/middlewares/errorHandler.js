function errorHandler(err, req, res, next) {
  console.error('Error handler caught:', err);
  const status = err.status || 500;
  res.status(status).json({
    message: err.message || 'Serverda xatolik yuz berdi',
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
  });
}

module.exports = errorHandler;
