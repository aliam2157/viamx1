/**
 * Wrapper برای توابع async در Express
 * این تابع خطاهای Promise رو به middleware بعدی (errorHandler) می‌فرستد
 * دیگر نیازی به نوشتن try/catch در هر کنترلر نیست
 * 
 * @param {Function} fn - تابع async کنترلر
 * @returns {Function} - تابع جدید با قابلیت هندل خودکار خطا
 */

const catchAsync = (fn) => {
  return (req, res, next) => {
    // اجرای تابع اصلی و گرفتن هر خطایی که رخ می‌دهد
    Promise.resolve(fn(req, res, next)).catch((error) => {
      // اضافه کردن اطلاعات درخواست به خطا برای لاگ بهتر
      error.requestInfo = {
        method: req.method,
        url: req.originalUrl,
        ip: req.ip,
        userId: req.user?._id,
        body: process.env.NODE_ENV === 'development' ? req.body : undefined
      };
      
      // ارسال خطا به next (که به errorHandler می‌رود)
      next(error);
    });
  };
};

module.exports = catchAsync;