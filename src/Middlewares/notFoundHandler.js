const { NotFoundError } = require('../utils/AppError');

/**
 * Middleware برای هندل کردن مسیرهایی که وجود ندارند
 * این middleware باید قبل از errorHandler قرار بگیرد
 */
const notFoundHandler = (req, res, next) => {
  const message = `مسیر ${req.originalUrl} با متد ${req.method} در سرور وجود ندارد`;
  const error = new NotFoundError('مسیر درخواستی', {
    url: req.originalUrl,
    method: req.method,
    availableMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
  });
  
  next(error);
};

module.exports = notFoundHandler;