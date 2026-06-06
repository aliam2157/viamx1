const winston = require('winston');
const path = require('path');

/**
 * پیکربندی لاگر حرفه‌ای با وینستون
 * لاگ‌ها هم در کنسول نمایش داده می‌شوند و هم در فایل ذخیره می‌شوند
 */

// فرمت سفارشی برای لاگ‌ها
const customFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.printf(({ level, message, timestamp, stack, ...meta }) => {
    let log = `${timestamp} [${level.toUpperCase()}]: ${message}`;
    
    if (Object.keys(meta).length > 0 && meta.stack !== stack) {
      log += `\nMetadata: ${JSON.stringify(meta, null, 2)}`;
    }
    
    if (stack) {
      log += `\nStack: ${stack}`;
    }
    
    return log;
  })
);

// ایجاد لاگرها
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: customFormat,
  transports: [
    // لاگ خطاها در فایل مجزا
    new winston.transports.File({
      filename: path.join('logs', 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    
    // لاگ تمام درخواست‌ها در فایل جداگانه
    new winston.transports.File({
      filename: path.join('logs', 'combined.log'),
      maxsize: 5242880,
      maxFiles: 5,
    }),
    
    // لاگ خطاهای امنیتی
    new winston.transports.File({
      filename: path.join('logs', 'security.log'),
      level: 'warn',
      maxsize: 5242880,
      maxFiles: 3,
    })
  ],
  
  // استثناهای مدیریت نشده
  exceptionHandlers: [
    new winston.transports.File({ 
      filename: path.join('logs', 'exceptions.log') 
    })
  ],
  
  // پرامیس‌های rejected مدیریت نشده
  rejectionHandlers: [
    new winston.transports.File({ 
      filename: path.join('logs', 'rejections.log') 
    })
  ]
});

// در محیط توسعه، لاگ را در کنسول هم نمایش بده
if (process.env.NODE_ENV === 'development') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  }));
}

/**
 * لاگ کردن خطا با اطلاعات کامل
 * @param {Error} error - آبجکت خطا
 * @param {Object} req - درخواست Express (اختیاری)
 */
const logError = (error, req = null) => {
  const logData = {
    name: error.name,
    message: error.message,
    statusCode: error.statusCode,
    errorCode: error.errorCode,
    isOperational: error.isOperational,
    timestamp: error.timestamp || new Date().toISOString()
  };
  
  // اضافه کردن اطلاعات درخواست اگر وجود داشته باشد
  if (req) {
    logData.request = {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userId: req.user?._id,
      userAgent: req.get('user-agent')
    };
    
    // در محیط توسعه، body درخواست را هم لاگ کن
    if (process.env.NODE_ENV === 'development' && req.body) {
      logData.request.body = req.body;
    }
  }
  
  // اضافه کردن stack trace در محیط توسعه
  if (process.env.NODE_ENV === 'development' && error.stack) {
    logData.stack = error.stack;
  }
  
  // سطح لاگ بر اساس statusCode
  if (error.statusCode >= 500) {
    logger.error(error.message, logData);
  } else if (error.statusCode >= 400) {
    logger.warn(error.message, logData);
  } else {
    logger.info(error.message, logData);
  }
};

/**
 * لاگ کردن رویدادهای امنیتی
 * @param {string} event - نوع رویداد امنیتی
 * @param {Object} data - اطلاعات اضافی
 * @param {Object} req - درخواست Express
 */
const logSecurityEvent = (event, data = {}, req = null) => {
  const securityLog = {
    event,
    ...data,
    timestamp: new Date().toISOString()
  };
  
  if (req) {
    securityLog.request = {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userId: req.user?._id
    };
  }
  
  logger.warn(`[SECURITY] ${event}`, securityLog);
};

module.exports = {
  logger,
  logError,
  logSecurityEvent
};