const mongoose = require('mongoose');
const envConfig = require('./env');
const { logger } = require('../src/services/errorLogger');
const { AppError } = require('../src/utils/AppError');

/**
 * کلاس مدیریت اتصال به MongoDB با قابلیت Singleton
 * و مدیریت کامل خطاها و Reconnection
 */
class Database {
  constructor() {
    // الگوی Singleton
    if (Database.instance) {
      return Database.instance;
    }
    
    this.connection = null;
    this.isConnected = false;
    this.retryCount = 0;
    this.maxRetries = 5;
    this.retryInterval = 5000; // 5 ثانیه
    this.status = 'disconnected';
    
    Database.instance = this;
  }

  /**
   * پیکربندی event handlers مونگو
   */
  setupEventHandlers() {
    // اتصال موفق
    mongoose.connection.on('connected', () => {
      this.isConnected = true;
      this.status = 'connected';
      this.retryCount = 0;
      logger.info('✅ MongoDB connected successfully', {
        host: mongoose.connection.host,
        port: mongoose.connection.port,
        name: mongoose.connection.name,
        poolSize: mongoose.connection.client?.options?.maxPoolSize
      });
    });

    // خطا در اتصال
    mongoose.connection.on('error', (err) => {
      this.isConnected = false;
      this.status = 'error';
      logger.error('❌ MongoDB connection error', {
        error: err.message,
        code: err.code,
        name: err.name
      });
      
      // تلاش برای reconnect در صورت قطع شدن
      if (this.retryCount < this.maxRetries) {
        this.handleDisconnection();
      }
    });

    // قطع اتصال
    mongoose.connection.on('disconnected', () => {
      this.isConnected = false;
      this.status = 'disconnected';
      logger.warn('⚠️ MongoDB disconnected');
      
      // تلاش برای reconnect
      if (this.retryCount < this.maxRetries) {
        this.handleDisconnection();
      }
    });

    // بازگشت اتصال بعد از قطعی
    mongoose.connection.on('reconnected', () => {
      this.isConnected = true;
      this.status = 'connected';
      this.retryCount = 0;
      logger.info('🔄 MongoDB reconnected successfully');
    });

    // خطاهای در حال اجرا (برای replica set)
    mongoose.connection.on('close', () => {
      logger.warn('🔒 MongoDB connection closed');
    });
  }

  /**
   * مدیریت قطعی اتصال و تلاش مجدد
   */
  async handleDisconnection() {
    if (this.retryCount >= this.maxRetries) {
      logger.error('❌ Maximum reconnection attempts reached. Giving up...');
      this.status = 'failed';
      
      if (process.env.NODE_ENV === 'production') {
        // در محیط production فقط لاگ کن و منتظر مداخله دستی باش
        logger.error('🚨 Database is down. Manual intervention required!');
      } else {
        // در محیط توسعه، برنامه را متوقف کن
        process.exit(1);
      }
      return;
    }

    this.retryCount++;
    logger.warn(`🔄 Attempting to reconnect (${this.retryCount}/${this.maxRetries})...`);

    setTimeout(async () => {
      try {
        await this.connect();
      } catch (error) {
        logger.error(`Reconnection attempt ${this.retryCount} failed:`, error.message);
        this.handleDisconnection();
      }
    }, this.retryInterval * this.retryCount); // فاصله زمانی تصاعدی
  }

  /**
   * اتصال به دیتابیس با اعتبارسنجی و مدیریت خطا
   */
  async connect() {
    // اگر قبلاً متصل شده، همان connection را برگردان
    if (this.isConnected && this.connection) {
      logger.info('Using existing database connection');
      return this.connection;
    }

    // اگر در حال اتصال هستیم، صبر کن
    if (this.status === 'connecting') {
      logger.info('Database connection already in progress, waiting...');
      await this.waitForConnection();
      return this.connection;
    }

    this.status = 'connecting';
    
    try {
      // دریافت تنظیمات دیتابیس
      const dbConfig = envConfig.getDatabaseConfig();
      
      // اعتبارسنجی URL دیتابیس
      if (!dbConfig.url || dbConfig.url === 'mongodb://localhost:27017/your-database') {
        throw new AppError(
          'DATABASE_URL در فایل env تنظیم نشده است',
          500,
          false,
          'DATABASE_CONFIG_ERROR'
        );
      }

      // تنظیمات پیشرفته مونگو
      const mongooseOptions = {
        ...dbConfig.options,
        autoIndex: process.env.NODE_ENV === 'development', // فقط در توسعه
        autoCreate: true,
        // تنظیمات connection pool
        maxPoolSize: dbConfig.options.maxPoolSize,
        minPoolSize: dbConfig.options.minPoolSize,
        // تنظیمات timeout
        serverSelectionTimeoutMS: dbConfig.options.serverSelectionTimeoutMS,
        socketTimeoutMS: dbConfig.options.socketTimeoutMS,
        // تنظیمات retry
        retryWrites: true,
        retryReads: true,
      };

      // اتصال به دیتابیس
      logger.info('🔄 Connecting to MongoDB...', {
        host: this.extractHostFromUrl(dbConfig.url),
        poolSize: mongooseOptions.maxPoolSize
      });

      this.connection = await mongoose.connect(dbConfig.url, mongooseOptions);
      
      // تنظیم event handlers
      this.setupEventHandlers();
      
      this.isConnected = true;
      this.status = 'connected';
      this.retryCount = 0;
      
      // لاگ اطلاعات اتصال
      logger.info('✅ Database connection established', {
        database: this.connection.connection.name,
        host: this.connection.connection.host,
        port: this.connection.connection.port,
        models: Object.keys(this.connection.models).length,
        poolSize: this.connection.connection.client?.options?.maxPoolSize
      });

      return this.connection;
      
    } catch (error) {
      this.status = 'error';
      this.isConnected = false;
      
      // لاگ خطای کامل
      logger.error('❌ Failed to connect to database', {
        error: error.message,
        code: error.code,
        name: error.name,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
      
      // تحلیل خطاهای رایج
      const analyzedError = this.analyzeConnectionError(error);
      
      if (analyzedError.isCritical) {
        // خطاهای بحرانی: برنامه را متوقف کن
        logger.error(`🚨 ${analyzedError.message}`);
        process.exit(1);
      } else {
        // خطاهای غیر بحرانی: تلاش مجدد
        logger.warn(`⚠️ ${analyzedError.message}`);
        await this.handleDisconnection();
      }
      
      throw new AppError(
        `اتصال به دیتابیس امکان‌پذیر نیست: ${analyzedError.userMessage}`,
        503,
        false,
        'DATABASE_CONNECTION_ERROR'
      );
    }
  }

  /**
   * تحلیل خطاهای اتصال به دیتابیس
   */
  analyzeConnectionError(error) {
    const errorMap = {
      'ECONNREFUSED': {
        isCritical: false,
        userMessage: 'سرور دیتابیس پاسخ نمی‌دهد',
        technicalMessage: 'Connection refused - MongoDB server is not running'
      },
      'Authentication failed': {
        isCritical: true,
        userMessage: 'نام کاربری یا رمز عبور دیتابیس اشتباه است',
        technicalMessage: 'Database authentication failed'
      },
      'getaddrinfo ENOTFOUND': {
        isCritical: true,
        userMessage: 'آدرس سرور دیتابیس معتبر نیست',
        technicalMessage: 'Invalid database host address'
      },
      'MongooseServerSelectionError': {
        isCritical: false,
        userMessage: 'سرور دیتابیس در دسترس نیست',
        technicalMessage: 'No MongoDB server available'
      },
      'timeout': {
        isCritical: false,
        userMessage: 'اتصال به دیتابیس زمان‌بر شد',
        technicalMessage: 'Connection timeout'
      }
    };

    for (const [key, value] of Object.entries(errorMap)) {
      if (error.message.includes(key) || error.code === key) {
        return value;
      }
    }

    return {
      isCritical: true,
      userMessage: 'خطای ناشناخته در اتصال به دیتابیس',
      technicalMessage: error.message
    };
  }

  /**
   * استخراج host از URL دیتابیس (برای لاگ)
   */
  extractHostFromUrl(url) {
    try {
      const match = url.match(/mongodb(?:\+srv)?:\/\/([^\/]+)/);
      return match ? match[1] : 'unknown';
    } catch {
      return 'unknown';
    }
  }

  /**
   * منتظر ماندن برای اتصال (برای درخواست‌های همزمان)
   */
  async waitForConnection(timeout = 30000) {
    const startTime = Date.now();
    
    while (!this.isConnected && (Date.now() - startTime) < timeout) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    if (!this.isConnected) {
      throw new AppError('Timeout waiting for database connection', 503, false);
    }
    
    return this.connection;
  }

  /**
   * قطع اتصال از دیتابیس (graceful shutdown)
   */
  async disconnect() {
    if (!this.isConnected) {
      logger.info('Database already disconnected');
      return;
    }

    try {
      logger.info('🔄 Disconnecting from MongoDB...');
      await mongoose.disconnect();
      this.isConnected = false;
      this.status = 'disconnected';
      this.connection = null;
      logger.info('✅ MongoDB disconnected successfully');
    } catch (error) {
      logger.error('❌ Error disconnecting from MongoDB:', error);
      throw error;
    }
  }

  /**
   * بررسی سلامت دیتابیس
   */
  async healthCheck() {
    if (!this.isConnected || !mongoose.connection.db) {
      return {
        status: 'disconnected',
        timestamp: new Date().toISOString(),
        details: {
          isConnected: this.isConnected,
          hasDb: !!mongoose.connection.db,
          status: this.status
        }
      };
    }

    try {
      // اجرای یک دستور ساده برای بررسی سلامت
      await mongoose.connection.db.admin().ping();
      
      // دریافت آمار دیتابیس
      const stats = await mongoose.connection.db.stats();
      
      return {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        details: {
          isConnected: this.isConnected,
          databaseName: mongoose.connection.name,
          host: mongoose.connection.host,
          port: mongoose.connection.port,
          collections: stats.collections,
          objects: stats.objects,
          avgObjSize: stats.avgObjSize,
          dataSize: stats.dataSize,
          storageSize: stats.storageSize,
          indexes: stats.indexes,
          indexSize: stats.indexSize
        }
      };
    } catch (error) {
      logger.error('Database health check failed:', error);
      return {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error.message,
        details: {
          isConnected: this.isConnected,
          status: this.status
        }
      };
    }
  }

  /**
   * دریافت اتصال فعلی (با بررسی وجود)
   */
  getConnection() {
    if (!this.isConnected || !this.connection) {
      throw new AppError(
        'Database connection is not established',
        503,
        false,
        'NO_DATABASE_CONNECTION'
      );
    }
    return this.connection;
  }

  /**
   * دریافت mongoose instance
   */
  getMongoose() {
    return mongoose;
  }
}

// ایجاد نمونه Singleton
const database = new Database();

// هندل کردن graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, closing database connection...');
  await database.disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, closing database connection...');
  await database.disconnect();
  process.exit(0);
});

module.exports = database;