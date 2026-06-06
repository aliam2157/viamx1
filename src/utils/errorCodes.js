/**
 * لیست کدهای استاندارد خطا برای کل پروژه
 * این کدها به فرانت‌اند کمک می‌کنند خطاها را به درستی شناسایی و نمایش دهد
 */

const ErrorCodes = {
  // خطاهای عمومی (1000-1999)
  UNKNOWN_ERROR: 'ERR_1000',
  BAD_REQUEST: 'ERR_1001',
  UNAUTHORIZED: 'ERR_1002',
  FORBIDDEN: 'ERR_1003',
  NOT_FOUND: 'ERR_1004',
  METHOD_NOT_ALLOWED: 'ERR_1005',
  TOO_MANY_REQUESTS: 'ERR_1006',
  
  // خطاهای دیتابیس (2000-2999)
  DATABASE_CONNECTION_ERROR: 'ERR_2000',
  DATABASE_QUERY_ERROR: 'ERR_2001',
  DUPLICATE_KEY_ERROR: 'ERR_2002',
  VALIDATION_ERROR: 'ERR_2003',
  CAST_ERROR: 'ERR_2004',
  
  // خطاهای احراز هویت (3000-3999)
  INVALID_TOKEN: 'ERR_3000',
  TOKEN_EXPIRED: 'ERR_3001',
  USER_NOT_FOUND: 'ERR_3002',
  WRONG_PASSWORD: 'ERR_3003',
  ACCOUNT_LOCKED: 'ERR_3004',
  EMAIL_NOT_VERIFIED: 'ERR_3005',
  
  // خطاهای محصول و فروشگاه (4000-4999)
  PRODUCT_NOT_FOUND: 'ERR_4000',
  PRODUCT_OUT_OF_STOCK: 'ERR_4001',
  CATEGORY_NOT_FOUND: 'ERR_4002',
  CART_EMPTY: 'ERR_4003',
  INSUFFICIENT_STOCK: 'ERR_4004',
  
  // خطاهای پرداخت (5000-5999)
  PAYMENT_FAILED: 'ERR_5000',
  INSUFFICIENT_BALANCE: 'ERR_5001',
  TRANSACTION_ERROR: 'ERR_5002',
  
  // خطاهای فایل (6000-6999)
  FILE_TOO_LARGE: 'ERR_6000',
  INVALID_FILE_TYPE: 'ERR_6001',
  UPLOAD_FAILED: 'ERR_6002',
  
  // خطاهای ریت لیمیت (7000-7999)
  RATE_LIMIT_EXCEEDED: 'ERR_7000',
  
  // خطاهای سرویس‌های خارجی (8000-8999)
  EMAIL_SEND_FAILED: 'ERR_8000',
  CLOUDINARY_ERROR: 'ERR_8001',
  REDIS_CONNECTION_ERROR: 'ERR_8002'
};

/**
 * دریافت پیام پیش‌فرض برای هر کد خطا
 * @param {string} errorCode 
 * @returns {string}
 */
const getErrorMessage = (errorCode) => {
  const messages = {
    [ErrorCodes.UNKNOWN_ERROR]: 'خطای ناشناخته رخ داده است',
    [ErrorCodes.BAD_REQUEST]: 'درخواست شما معتبر نیست',
    [ErrorCodes.UNAUTHORIZED]: 'لطفاً وارد حساب کاربری خود شوید',
    [ErrorCodes.FORBIDDEN]: 'شما دسترسی به این بخش را ندارید',
    [ErrorCodes.NOT_FOUND]: 'منبع درخواستی یافت نشد',
    [ErrorCodes.TOO_MANY_REQUESTS]: 'تعداد درخواست‌های شما بیش از حد مجاز است',
    [ErrorCodes.DATABASE_CONNECTION_ERROR]: 'مشکل در اتصال به پایگاه داده',
    [ErrorCodes.INVALID_TOKEN]: 'توکن احراز هویت نامعتبر است',
    [ErrorCodes.TOKEN_EXPIRED]: 'توکن احراز هویت منقضی شده است',
    [ErrorCodes.PRODUCT_NOT_FOUND]: 'محصول مورد نظر یافت نشد',
    [ErrorCodes.PRODUCT_OUT_OF_STOCK]: 'این محصول موجود نیست',
    [ErrorCodes.INSUFFICIENT_STOCK]: 'موجودی محصول کافی نیست',
    [ErrorCodes.FILE_TOO_LARGE]: 'حجم فایل بیش از حد مجاز است',
    [ErrorCodes.INVALID_FILE_TYPE]: 'نوع فایل مجاز نیست'
  };
  
  return messages[errorCode] || 'خطایی رخ داده است';
};

module.exports = { ErrorCodes, getErrorMessage };