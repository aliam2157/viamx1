const { logger } = require('../src/services/errorLogger');

/**
 * کلاس مدیریت Redis - در محیط توسعه غیرفعال است
 */
class RedisManager {
  constructor() {
    if (RedisManager.instance) {
      return RedisManager.instance;
    }
    
    this.client = null;
    this.isConnected = false;
    this.isEnabled = process.env.NODE_ENV === 'production' && 
                    process.env.REDIS_HOST && 
                    process.env.REDIS_PORT;
    
    RedisManager.instance = this;
    
    if (!this.isEnabled) {
      logger.info('Redis is disabled (development mode or not configured)');
    }
  }

  /**
   * اتصال به Redis (فقط در تولید)
   */
  async connect() {
    if (!this.isEnabled) {
      return null;
    }
    
    if (this.isConnected && this.client) {
      return this.client;
    }

    try {
      const Redis = require('ioredis');
      
      this.client = new Redis({
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT) || 6379,
        password: process.env.REDIS_PASSWORD,
        db: parseInt(process.env.REDIS_DB) || 0,
        retryStrategy: (times) => {
          if (times > 3) {
            logger.warn('Redis connection failed after 3 retries, disabling...');
            this.isEnabled = false;
            return null;
          }
          return Math.min(times * 100, 2000);
        },
        maxRetriesPerRequest: 1,
        enableReadyCheck: true,
        lazyConnect: true
      });

      this.client.on('connect', () => {
        this.isConnected = true;
        logger.info('✅ Redis connected successfully');
      });

      this.client.on('error', (error) => {
        this.isConnected = false;
        logger.warn('Redis connection error, falling back to memory store:', error.message);
        this.isEnabled = false;
      });

      await this.client.connect();
      return this.client;
      
    } catch (error) {
      logger.warn('Failed to connect to Redis, continuing without it:', error.message);
      this.isEnabled = false;
      return null;
    }
  }

  /**
   * دریافت کلاینت Redis
   */
  getClient() {
    if (!this.isEnabled || !this.isConnected || !this.client) {
      return null;
    }
    return this.client;
  }

  /**
   * بررسی سلامت Redis
   */
  async healthCheck() {
    if (!this.isEnabled || !this.isConnected) {
      return { status: 'disabled', message: 'Redis is not enabled' };
    }

    try {
      const pong = await this.client.ping();
      return { status: pong === 'PONG' ? 'healthy' : 'unhealthy' };
    } catch (error) {
      return { status: 'unhealthy', error: error.message };
    }
  }

  /**
   * قطع اتصال
   */
  async disconnect() {
    if (this.client && this.isConnected) {
      await this.client.quit();
      this.isConnected = false;
      logger.info('Redis disconnected');
    }
  }
}

module.exports = new RedisManager();