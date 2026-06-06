# 🛍️ Vimax1 - API فروشگاه اینترنتی

[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)](https://nodejs.org/)
[![Express Version](https://img.shields.io/badge/express-4.18.2-blue)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/mongodb-latest-green)](https://www.mongodb.com/)

## 📋 معرفی پروژه

Vimax1 یک API حرفه‌ای برای فروشگاه اینترنتی است که با **Node.js**، **Express** و **MongoDB** ساخته شده است. این پروژه با معماری لایه‌لایه (Layered Architecture) طراحی شده و برای مدیریت **۱۰۰۰+ کاربر همزمان** بهینه شده است.

## ✨ ویژگی‌های اصلی

- ✅ **معماری حرفه‌ای**: لایه‌های جداگانه (Route, Controller, Service, Model)
- ✅ **مدیریت خطای یکپارچه**: سیستم پیشرفته هندل خطا با لاگ‌گیری
- ✅ **Rate Limiting**: محافظت در برابر حملات DDOS (قابل استفاده با Redis)
- ✅ **اتصال به MongoDB**: با قابلیت Auto-reconnection و Singleton Pattern
- ✅ **Graceful Shutdown**: مدیریت نرم توقف سرور
- ✅ **امنیت بالا**: Helmet, CORS, XSS Protection, NoSQL Injection Prevention
- ✅ **مدیریت لاگ**: ذخیره لاگ‌ها در فایل با Winston

## 🛠️ تکنولوژی‌ها

- **Runtime**: Node.js (v18+)
- **Framework**: Express.js (v4.18.2)
- **Database**: MongoDB با Mongoose ODM
- **Logging**: Winston + Morgan
- **Authentication**: JWT + bcrypt
- **Validation**: Express-validator
- **File Upload**: Multer + Sharp
- **Rate Limiting**: Express-rate-limit (با پشتیبانی از Redis)

## 📦 نصب و راه‌اندازی

### پیش‌نیازها

- Node.js (نسخه 18 یا بالاتر)
- MongoDB (محلی یا Atlas)
- npm یا yarn

### مراحل نصب

1. **کلون کردن مخزن**
```bash
git clone https://github.com/aliam2157/vimax1.git
cd vimax1

    نصب پکیج‌ها

bash

npm install

    تنظیم متغیرهای محیطی

bash

cp .env.example .env
# سپس فایل .env را با مقادیر خود ویرایش کنید

    اجرای سرور

bash

# حالت توسعه
npm run dev

# حالت تولید
npm start

🔧 متغیرهای محیطی
env

NODE_ENV=development
PORT=3000
DATABASE_URL=mongodb://localhost:27017/vimax1
JWT_SECRET=your-super-secret-key

📁 ساختار پروژه
text

backend/
├── config/          # تنظیمات (دیتابیس، env)
├── src/
│   ├── controllers/ # کنترلرها
│   ├── middlewares/ # میان‌افزارها
│   ├── models/      # مدل‌های دیتابیس
│   ├── routes/      # مسیرها
│   ├── services/    # سرویس‌ها
│   └── utils/       # ابزارها
└── logs/           # فایل‌های لاگ

🧪 تست API

پس از اجرای سرور، می‌توانید API را تست کنید:
bash

# تست سلامت
curl http://localhost:3000/health

# تست API
curl http://localhost:3000/api/v1/test

🚀 دیپلوی
گزینه‌های پیشنهادی برای دیپلوی:

    Render: render.com

    Railway: railway.app

    Cyclic: cyclic.sh

    VPS: با استفاده از PM2 و Nginx

📄 لایسنس

ISC
👨‍💻 توسعه‌دهنده

    نام: aliam2157

    GitHub: @aliam2157

🤝 مشارکت

برای مشارکت در پروژه، لطفاً یک Pull Request ایجاد کنید.

⭐ اگر این پروژه برای شما مفید بود، به آن ستاره دهید



### **1.3 ایجاد فایل `.env.example` (الگو برای دیگران)**

```env
# Environment
NODE_ENV=development
PORT=3000

# Database - MongoDB
DATABASE_URL=mongodb://localhost:27017/vimax1
# DATABASE_URL=mongodb+srv://username:password@cluster.mongodb.net/vimax1

# JWT Authentication
JWT_SECRET=your-super-secret-key-min-32-characters
JWT_EXPIRES_IN=90d

# Rate Limiting (Redis - Optional for production)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# Database Pool Settings
DB_MAX_POOL_SIZE=10
DB_MIN_POOL_SIZE=2
DB_SERVER_SELECTION_TIMEOUT=5000
DB_SOCKET_TIMEOUT=45000

# Logging
LOG_LEVEL=info