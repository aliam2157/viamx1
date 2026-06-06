/**
 * کلاس پایه برای تمام خطاهای سفارشی برنامه
 * این کلاس از Error ارث‌بری می‌کند و قابلیت‌های بیشتری اضافه می‌کند
 */

class AppError extends Error {
  /**
   * سازنده کلاس AppError
   * @param {string} message - پیام خطا برای نمایش به کاربر
   * @param {number} statusCode - کد وضعیت HTTP (مثل 404, 500)
   * @param {boolean} isOperational - آیا خطای عملیاتی است یا خطای برنامه
   * @param {string} errorCode - کد خطای سفارشی برای شناسایی دقیق خطا
   * @param {any} details - جزئیات بیشتر درباره خطا (اختیاری)
   */
  constructor(message, statusCode, isOperational = true, errorCode = null, details = null) {
    super(message);
    
    // تنظیم خصوصیات اصلی
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = isOperational;
    this.errorCode = errorCode || this.generateErrorCode(statusCode);
    this.details = details;
    this.timestamp = new Date().toISOString();
    
    // ذخیره stack trace برای دیباگ (فقط در محیط توسعه)
    if (process.env.NODE_ENV === 'development') {
      Error.captureStackTrace(this, this.constructor);
    } else {
      // در محیط production، stack trace را حذف می‌کنیم (امنیت بیشتر)
      this.stack = undefined;
    }
  }

  /**
   * تولید خودکار کد خطا بر اساس وضعیت HTTP
   * @param {number} statusCode 
   * @returns {string}
   */
  generateErrorCode(statusCode) {
    const errorCodes = {
      400: 'BAD_REQUEST',
      401: 'UNAUTHORIZED',
      403: 'FORBIDDEN',
      404: 'NOT_FOUND',
      409: 'CONFLICT',
      422: 'VALIDATION_ERROR',
      429: 'TOO_MANY_REQUESTS',
      500: 'INTERNAL_SERVER_ERROR',
      503: 'SERVICE_UNAVAILABLE'
    };
    return errorCodes[statusCode] || 'UNKNOWN_ERROR';
  }

  /**
   * تبدیل خطا به JSON (برای پاسخ API)
   * @returns {Object}
   */
  toJSON() {
    const errorObject = {
      status: this.status,
      code: this.errorCode,
      message: this.message,
      timestamp: this.timestamp
    };

    // اضافه کردن جزئیات در صورت وجود
    if (this.details) {
      errorObject.details = this.details;
    }

    // اضافه کردن stack trace فقط در محیط توسعه
    if (process.env.NODE_ENV === 'development' && this.stack) {
      errorObject.stack = this.stack;
    }

    return errorObject;
  }
}

// ============== خطاهای از پیش تعریف شده ==============

/**
 * خطای 400 - Bad Request
 */
class BadRequestError extends AppError {
  constructor(message = 'درخواست نامعتبر است', details = null) {
    super(message, 400, true, 'BAD_REQUEST', details);
  }
}

/**
 * خطای 401 - Unauthorized
 */
class UnauthorizedError extends AppError {
  constructor(message = 'احراز هویت نشده است', details = null) {
    super(message, 401, true, 'UNAUTHORIZED', details);
  }
}

/**
 * خطای 403 - Forbidden
 */
class ForbiddenError extends AppError {
  constructor(message = 'دسترسی غیرمجاز است', details = null) {
    super(message, 403, true, 'FORBIDDEN', details);
  }
}

/**
 * خطای 404 - Not Found
 */
class NotFoundError extends AppError {
  constructor(resource = 'منبع', details = null) {
    super(`${resource} یافت نشد`, 404, true, 'NOT_FOUND', details);
  }
}

/**
 * خطای 409 - Conflict
 */
class ConflictError extends AppError {
  constructor(message = 'تداخل در داده‌ها', details = null) {
    super(message, 409, true, 'CONFLICT', details);
  }
}

/**
 * خطای 422 - Validation Error
 */
class ValidationError extends AppError {
  constructor(message = 'داده‌های ورودی نامعتبر است', details = null) {
    super(message, 422, true, 'VALIDATION_ERROR', details);
  }
}

/**
 * خطای 429 - Too Many Requests
 */
class TooManyRequestsError extends AppError {
  constructor(message = 'تعداد درخواست‌ها بیش از حد مجاز است', details = null) {
    super(message, 429, true, 'TOO_MANY_REQUESTS', details);
  }
}

/**
 * خطای 500 - Internal Server Error
 */
class InternalServerError extends AppError {
  constructor(message = 'خطای داخلی سرور', details = null) {
    super(message, 500, false, 'INTERNAL_SERVER_ERROR', details);
  }
}

module.exports = {
  AppError,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  ValidationError,
  TooManyRequestsError,
  InternalServerError
};