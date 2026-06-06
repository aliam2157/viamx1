const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
require('express-async-errors');

const errorHandler = require('./middlewares/errorHandler');
const notFoundHandler = require('./middlewares/notFoundHandler');
const { rateLimiters } = require('./middlewares/rateLimitHandler');
const { logger } = require('./services/errorLogger');

const app = express();

// Middlewares عمومی
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// لاگ کردن درخواست‌ها (فقط در توسعه)
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined', {
    stream: { write: (message) => logger.info(message.trim()) }
  }));
}

// Rate Limiting - فقط در تولید واقعاً فعال می‌شود
// در توسعه، یک limiter ساده و سبک استفاده می‌شود
app.use('/api/auth', rateLimiters.auth);
app.use('/api', rateLimiters.general);
app.use('/api/upload', rateLimiters.upload);

// Routes تست
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    redis: process.env.NODE_ENV === 'production' ? 'configured' : 'disabled'
  });
});

app.get('/api/v1/test', (req, res) => {
  res.json({
    success: true,
    message: 'API is working!',
    timestamp: new Date().toISOString()
  });
});

// هندلرهای خطا (حتماً در انتها)
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;