const { validationResult } = require('express-validator');
const { ValidationError } = require('../utils/AppError');

/**
 * Middleware برای بررسی خطاهای اعتبارسنجی express-validator
 * این middleware باید بعد از validatorها و قبل از کنترلر قرار بگیرد
 */
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    // تبدیل خطاهای اعتبارسنجی به فرمت مناسب
    const formattedErrors = errors.array().map(error => ({
      field: error.path || error.param,
      message: error.msg,
      value: error.value
    }));
    
    const error = new ValidationError(
      'داده‌های ارسالی معتبر نیستند',
      formattedErrors
    );
    
    return next(error);
  }
  
  next();
};

/**
 * اعتبارسنجی سفارشی برای بررسی وجود فیلدهای اجباری
 * @param {Array} requiredFields - لیست فیلدهای اجباری
 */
const checkRequiredFields = (requiredFields) => {
  return (req, res, next) => {
    const missingFields = [];
    
    requiredFields.forEach(field => {
      const value = req.body[field];
      if (value === undefined || value === null || value === '') {
        missingFields.push(field);
      }
    });
    
    if (missingFields.length > 0) {
      const error = new ValidationError(
        'فیلدهای اجباری ارسال نشده‌اند',
        missingFields.map(field => ({
          field,
          message: `${field} اجباری است`
        }))
      );
      return next(error);
    }
    
    next();
  };
};

module.exports = {
  validateRequest,
  checkRequiredFields
};