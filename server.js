const app = require('./src/app');
const database = require('./config/database');
const databaseMonitor = require('./src/services/databaseMonitor');
const { logger } = require('./src/services/errorLogger');
const envConfig = require('./config/env');

const PORT = envConfig.getNumber('PORT', 3000);

let server;

/**
 * راه‌اندازی سرور با اتصال به دیتابیس
 */
const startServer = async () => {
  try {
    // 1. ابتدا به دیتابیس متصل شو
    logger.info('🚀 Starting server initialization...');
    logger.info('Environment:', envConfig.summary());
    
    await database.connect();
    
    // 2. شروع مانیتورینگ دیتابیس (اختیاری)
    if (process.env.NODE_ENV === 'production') {
      databaseMonitor.startMonitoring(60000); // هر 1 دقیقه
    }
    
    // 3. راه‌اندازی سرور Express
    server = app.listen(PORT, () => {
      logger.info(`✅ Server is running on port ${PORT}`);
      logger.info(`📡 Environment: ${envConfig.get('NODE_ENV')}`);
      logger.info(`🕐 Started at: ${new Date().toISOString()}`);
      
      // لاگ اطلاعات دیتابیس
      const health = database.healthCheck();
      logger.info('Database health:', health);
    });
    
  } catch (error) {
    logger.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

/**
 * Graceful Shutdown - مدیریت توقف نرم سرور
 */
const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received. Starting graceful shutdown...`);
  
  // 1. توقف دریافت درخواست‌های جدید
  if (server) {
    server.close(async () => {
      logger.info('HTTP server closed');
      
      // 2. قطع اتصال دیتابیس
      await database.disconnect();
      
      // 3. توقف مانیتورینگ
      databaseMonitor.stopMonitoring();
      
      logger.info('Graceful shutdown completed');
      process.exit(0);
    });
    
    // تایم‌اوت برای shutdown اجباری
    setTimeout(() => {
      logger.error('Could not close connections in time, forcefully shutting down');
      process.exit(1);
    }, 10000);
  } else {
    process.exit(0);
  }
};

// هندل کردن سیگنال‌های سیستم
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// هندل کردن خطاهای مدیریت نشده
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  gracefulShutdown('UNHANDLED_REJECTION');
});

// راه‌اندازی سرور
startServer();