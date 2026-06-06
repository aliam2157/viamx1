const { AppError, ValidationError } = require('../utils/AppError');
const { logError } = require('../services/errorLogger');
const { ErrorCodes, getErrorMessage } = require('../utils/errorCodes');
const mongoose = require('mongoose');

/**
 * هندل کردن خطاهای MongoDB
 */
const handleMongoError = (err) => {
  // خطای Duplicate Key (تکرار داده)
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    const message = `${field} تکراری است. لطفاً از مقدار دیگری استفاده کنید`;
    return new AppError(message, 409, true, ErrorCodes.DUPLICATE_KEY_ERROR, {
      field,
      value: err.keyValue[field]
    });
  }
  
  // خطای Validation (اعتبارسنجی MongoDB)
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map(e => ({
      field: e.path,
      message: e.message
    }));
    return new ValidationError('خطای اعتبارسنجی داده‌ها', errors);
  }
  
  // خطای Cast (تبدیل نوع اشتباه)
  if (err instanceof mongoose.Error.CastError) {
    const message = `${err.path} با مقدار ${err.value} نامعتبر است`;
    return new AppError(message, 400, true, ErrorCodes.CAST_ERROR, {
      field: err.path,
      value: err.value
    });
  }
  
  return err;
};

/**
 * هندل کردن خطاهای JWT
 */
const handleJWTError = (err) => {
  if (err.name === 'JsonWebTokenError') {
    return new AppError('توکن احراز هویت نامعتبر است', 401, true, ErrorCodes.INVALID_TOKEN);
  }
  if (err.name === 'TokenExpiredError') {
    return new AppError('توکن احراز هویت منقضی شده است', 401, true, ErrorCodes.TOKEN_EXPIRED);
  }
  return err;
};

/**
 * هندل کردن خطاهای Multer (آپلود فایل)
 */
const handleMulterError = (err) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return new AppError('حجم فایل بیش از حد مجاز است (حداکثر 5 مگابایت)', 400, true, ErrorCodes.FILE_TOO_LARGE);
  }
  if (err.code === 'LIMIT_FILE_COUNT') {
    return new AppError('تعداد فایل‌های آپلودی بیش از حد مجاز است', 400, true, ErrorCodes.FILE_TOO_LARGE);
  }
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return new AppError('نوع فایل ارسالی مجاز نیست', 400, true, ErrorCodes.INVALID_FILE_TYPE);
  }
  return err;
};

/**
 * MIDDLEWARE اصلی هندل خطا
 * این تابع آخرین middleware در اپلیکیشن است
 */
const errorHandler = (err, req, res, next) => {
  // لاگ خطا (با اطلاعات درخواست)
  logError(err, req);
  
  // مرحله 1: تبدیل خطاهای مختلف به AppError
  let error = { ...err };
  error.message = err.message;
  error.statusCode = err.statusCode || 500;
  error.status = err.status || 'error';
  error.errorCode = err.errorCode || ErrorCodes.UNKNOWN_ERROR;
  
  // هندل خطاهای MongoDB
  if (err.code === 11000 || err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) {
    error = handleMongoError(err);
  }
  
  // هندل خطاهای JWT
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    error = handleJWTError(err);
  }
  
  // هندل خطاهای Multer
  if (err.code?.startsWith('LIMIT_')) {
    error = handleMulterError(err);
  }
  
  // مرحله 2: ارسال پاسخ مناسب به کلاینت
  
  // پاسخ در محیط توسعه (جزئیات کامل)
  if (process.env.NODE_ENV === 'development') {
    return res.status(error.statusCode).json({
      status: error.status,
      code: error.errorCode,
      message: error.message,
      details: error.details || null,
      stack: error.stack || err.stack,
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
      method: req.method
    });
  }
  
  // پاسخ در محیط تولید (فقط اطلاعات امن و لازم)
  // خطاهای عملیاتی (۴xx): پیام خطا را به کاربر نمایش بده
  if (error.isOperational || (error.statusCode >= 400 && error.statusCode < 500)) {
    return res.status(error.statusCode).json({
      status: error.status,
      code: error.errorCode,
      message: error.message,
      details: error.details || null,
      timestamp: new Date().toISOString()
    });
  }
  
  // خطاهای برنامه (۵xx): پیام عمومی نمایش بده
  console.error('🔥 خطای غیرمنتظره:', err);
  return res.status(500).json({
    status: 'error',
    code: ErrorCodes.INTERNAL_SERVER_ERROR,
    message: 'خطای داخلی سرور. لطفاً دقایقی دیگر تلاش کنید',
    timestamp: new Date().toISOString()
  });
};

module.exports = errorHandler;