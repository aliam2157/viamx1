const dotenv = require('dotenv');
const path = require('path');

// بارگذاری متغیرهای محیطی
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

/**
 * کلاس مدیریت متغیرهای محیطی
 */
class EnvConfig {
  constructor() {
    // فقط متغیرهای واقعاً ضروری را بررسی کن
    this.validateRequiredEnv();
  }

  /**
   * اعتبارسنجی فقط متغیرهای ضروری
   */
  validateRequiredEnv() {
    // فقط این متغیرها واقعاً ضروری هستند
    const requiredEnvVars = [
      'NODE_ENV',
      'PORT',
      'DATABASE_URL',
      'JWT_SECRET'
    ];
    
    // DATABASE_PASSWORD را از لیست ضروری حذف کردیم چون در URL است

    const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

    if (missingVars.length > 0) {
      throw new Error(
        `❌ متغیرهای محیطی زیر تعریف نشدهاند:\n${missingVars.join('\n')}\n` +
        'لطفاً فایل .env را بررسی کنید'
      );
    }

    // بررسی JWT_SECRET (اختیاری - فقط هشدار)
    if (process.env.JWT_SECRET === 'your-super-secret-key' || 
        (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32)) {
      console.warn(
        '⚠️  Warning: JWT_SECRET is weak. Please use a strong secret key.\n' +
        "You can generate one with: node -e \"console.log(require('crypto').randomBytes(64).toString('hex'))\""
      );
    }
  }

  /**
   * دریافت متغیر محیطی
   */
  get(key, defaultValue = null) {
    const value = process.env[key];
    if (!value && defaultValue === null) {
      throw new Error(`❌ متغیر محیطی ${key} تعریف نشده است`);
    }
    return value || defaultValue;
  }

  /**
   * دریافت متغیر عددی
   */
  getNumber(key, defaultValue = null) {
    const value = this.get(key, defaultValue);
    const num = Number(value);
    if (isNaN(num)) {
      throw new Error(`❌ متغیر محیطی ${key} باید عدد باشد (مقدار فعلی: ${value})`);
    }
    return num;
  }

  /**
   * دریافت متغیر boolean
   */
  getBoolean(key, defaultValue = false) {
    const value = this.get(key, defaultValue.toString());
    return value === 'true' || value === '1' || value === 'yes';
  }

  /**
   * دریافت تنظیمات دیتابیس
   * رمز عبور را از URL استخراج می‌کند یا اگر نیاز باشد جایگزین می‌کند
   */
  getDatabaseConfig() {
    let databaseUrl = this.get('DATABASE_URL');
    
    // اگر در URL از <PASSWORD> استفاده شده، آن را با مقدار واقعی جایگزین کن
    if (databaseUrl.includes('<PASSWORD>')) {
      const password = this.get('DATABASE_PASSWORD');
      if (!password) {
        throw new Error(
          '❌ در DATABASE_URL از <PASSWORD> استفاده شده اما DATABASE_PASSWORD تعریف نشده است'
        );
      }
      databaseUrl = databaseUrl.replace('<PASSWORD>', encodeURIComponent(password));
    }
    
    if (databaseUrl.includes('<password>')) {
      const password = this.get('DATABASE_PASSWORD');
      if (!password) {
        throw new Error(
          '❌ در DATABASE_URL از <password> استفاده شده اما DATABASE_PASSWORD تعریف نشده است'
        );
      }
      databaseUrl = databaseUrl.replace('<password>', encodeURIComponent(password));
    }

    return {
      url: databaseUrl,
      options: {
        maxPoolSize: this.getNumber('DB_MAX_POOL_SIZE', 10),
        minPoolSize: this.getNumber('DB_MIN_POOL_SIZE', 2),
        serverSelectionTimeoutMS: this.getNumber('DB_SERVER_SELECTION_TIMEOUT', 5000),
        socketTimeoutMS: this.getNumber('DB_SOCKET_TIMEOUT', 45000),
        family: 4, // استفاده از IPv4
        retryWrites: true,
        retryReads: true,
        heartbeatFrequencyMS: 10000,
        // تنظیمات SSL برای محیط تولید
        ...(process.env.NODE_ENV === 'production' && {
          tls: true,
          tlsAllowInvalidCertificates: false,
        })
      }
    };
  }

  /**
   * دریافت تنظیمات Redis
   */
  getRedisConfig() {
    return {
      host: this.get('REDIS_HOST', 'localhost'),
      port: this.getNumber('REDIS_PORT', 6379),
      password: this.get('REDIS_PASSWORD', null),
      db: this.getNumber('REDIS_DB', 0),
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      }
    };
  }

  /**
   * نمایش خلاصه تنظیمات (برای دیباگ - بدون اطلاعات حساس)
   */
  summary() {
    const dbUrl = this.get('DATABASE_URL', '');
    // مخفی کردن اطلاعات حساس در URL
    const hiddenDbUrl = dbUrl.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@');
    
    return {
      NODE_ENV: this.get('NODE_ENV'),
      PORT: this.get('PORT'),
      DATABASE_URL: hiddenDbUrl,
      JWT_SECRET: this.get('JWT_SECRET') ? '***' : 'NOT SET',
      REDIS_HOST: this.get('REDIS_HOST', 'localhost')
    };
  }
}

// ایجاد نمونه Singleton
const envConfig = new EnvConfig();

module.exports = envConfig;