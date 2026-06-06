const rateLimit = require('express-rate-limit');
const { TooManyRequestsError } = require('../utils/AppError');
const { logger } = require('../services/errorLogger');

// بررسی محیط - در توسعه از Memory Store استفاده کن
const isProduction = process.env.NODE_ENV === 'production';
const isRedisAvailable = process.env.REDIS_HOST && process.env.REDIS_PORT;

/**
 * ایجاد limiter سفارشی برای API
 */
const createRateLimiter = (options = {}) => {
  const defaultOptions = {
    windowMs: 15 * 60 * 1000, // 15 دقیقه
    max: 100, // حداکثر 100 درخواست
    message: 'تعداد درخواست‌های شما بیش از حد مجاز است. لطفاً بعداً تلاش کنید',
    statusCode: 429,
    keyGenerator: (req) => req.user?.id || req.ip,
    handler: (req, res, next) => {
      const error = new TooManyRequestsError(
        'تعداد درخواست‌های شما بیش از حد مجاز است',
        { retryAfter: Math.ceil(options.windowMs / 1000), limit: options.max || 100 }
      );
      next(error);
    },
    skip: (req) => req.path === '/health',
    standardHeaders: true, // ارسال RateLimit-* headers
    legacyHeaders: false,
  };
  
  const finalOptions = { ...defaultOptions, ...options };
  
  // فقط در تولید و در صورت وجود Redis از Redis Store استفاده کن
  if (isProduction && isRedisAvailable) {
    try {
      // تلاش برای استفاده از Redis (فقط در صورتی که واقعاً نیاز باشد)
      const RedisStore = require('rate-limit-redis');
      const Redis = require('ioredis');
      
      const redisClient = new Redis({
        host: process.env.REDIS_HOST,
        port: process.env.REDIS_PORT,
        password: process.env.REDIS_PASSWORD,
        enableReadyCheck: false,
        lazyConnect: true,
        retryStrategy: () => null // غیرفعال کردن retry خودکار
      });
      
      finalOptions.store = new RedisStore({
        sendCommand: (...args) => redisClient.call(...args),
        prefix: 'rl:'
      });
      
      logger.info('✅ Rate limiting using Redis store');
    } catch (error) {
      logger.warn('⚠️ Redis not available, falling back to MemoryStore', error.message);
      // در صورت خطای Redis، از حافظه استفاده کن
    }
  } else {
    logger.info('📝 Rate limiting using MemoryStore (development mode)');
  }
  
  return rateLimit(finalOptions);
};

// Rate limiters مختلف
const rateLimiters = {
  auth: createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5, // حداکثر 5 تلاش برای احراز هویت
    keyGenerator: (req) => req.body.email || req.ip
  }),
  
  general: createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 100
  }),
  
  strict: createRateLimiter({
    windowMs: 60 * 60 * 1000,
    max: 200
  }),
  
  upload: createRateLimiter({
    windowMs: 60 * 60 * 1000,
    max: 20
  })
};

module.exports = { rateLimiters };