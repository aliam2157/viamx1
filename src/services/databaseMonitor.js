const database = require('../../config/database');
const { logger } = require('./errorLogger');

/**
 * سرویس مانیتورینگ سلامت دیتابیس
 */
class DatabaseMonitor {
  constructor() {
    this.isMonitoring = false;
    this.monitorInterval = null;
    this.metrics = {
      connectionUptime: 0,
      reconnectCount: 0,
      lastError: null,
      lastHealthCheck: null
    };
  }

  /**
   * شروع مانیتورینگ
   */
  startMonitoring(intervalMs = 30000) {
    if (this.isMonitoring) {
      logger.warn('Database monitoring already running');
      return;
    }

    this.isMonitoring = true;
    this.monitorInterval = setInterval(async () => {
      await this.performHealthCheck();
    }, intervalMs);

    logger.info(`Database monitoring started (interval: ${intervalMs}ms)`);
  }

  /**
   * توقف مانیتورینگ
   */
  stopMonitoring() {
    if (this.monitorInterval) {
      clearInterval(this.monitorInterval);
      this.isMonitoring = false;
      logger.info('Database monitoring stopped');
    }
  }

  /**
   * اجرای بررسی سلامت
   */
  async performHealthCheck() {
    try {
      const health = await database.healthCheck();
      this.metrics.lastHealthCheck = new Date().toISOString();
      
      if (health.status !== 'healthy') {
        logger.warn('Database health check warning', health);
      }
      
      // لاگ دوره‌ای وضعیت (هر 10 بار)
      if (Math.random() < 0.1) {
        logger.info('Database health status', health);
      }
      
      return health;
      
    } catch (error) {
      logger.error('Health check failed:', error);
      this.metrics.lastError = {
        message: error.message,
        timestamp: new Date().toISOString()
      };
      return { status: 'error', error: error.message };
    }
  }

  /**
   * دریافت آمار دیتابیس
   */
  async getDatabaseStats() {
    try {
      const mongoose = database.getMongoose();
      const stats = await mongoose.connection.db.stats();
      
      return {
        collections: stats.collections,
        objects: stats.objects,
        avgObjSize: stats.avgObjSize,
        dataSize: (stats.dataSize / 1024 / 1024).toFixed(2) + ' MB',
        storageSize: (stats.storageSize / 1024 / 1024).toFixed(2) + ' MB',
        indexes: stats.indexes,
        indexSize: (stats.indexSize / 1024 / 1024).toFixed(2) + ' MB'
      };
    } catch (error) {
      logger.error('Failed to get database stats:', error);
      return null;
    }
  }

  /**
   * دریافت لیست مدل‌ها و تعداد رکوردها
   */
  async getModelStats() {
    const mongoose = database.getMongoose();
    const models = mongoose.models;
    const stats = {};
    
    for (const [name, model] of Object.entries(models)) {
      try {
        const count = await model.countDocuments();
        stats[name] = { count };
      } catch (error) {
        stats[name] = { count: 'error', error: error.message };
      }
    }
    
    return stats;
  }

  /**
   * گرفتن خلاصه وضعیت
   */
  getStatus() {
    return {
      isConnected: database.isConnected,
      status: database.status,
      retryCount: database.retryCount,
      metrics: this.metrics,
      uptime: process.uptime()
    };
  }
}

module.exports = new DatabaseMonitor();