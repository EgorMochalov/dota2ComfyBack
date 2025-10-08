// config/config.js
require('dotenv').config();

module.exports = {
  // Основные настройки
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // JWT
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  
  // База данных - используем DATABASE_URL от Railway
  database: {
    url: process.env.DATABASE_URL,
    dialect: 'postgres',
    dialectOptions: process.env.NODE_ENV === 'production' ? {
      ssl: {
        require: true,
        rejectUnauthorized: false
      }
    } : {}
  },
  
  // Redis - используем REDIS_URL от Railway
  redis: {
    url: process.env.REDIS_URL,
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || null,
  },
  
  // Загрузка файлов
  upload: {
    maxFileSize: 5 * 1024 * 1024, // 5MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    uploadPath: process.env.UPLOAD_PATH || 'uploads',
  },
  
  yandexCloud: {
    accessKeyId: process.env.YC_ACCESS_KEY_ID,
    secretAccessKey: process.env.YC_SECRET_ACCESS_KEY,
    bucket: process.env.YC_BUCKET_NAME,
    region: process.env.YC_REGION || 'ru-central1',
    endpoint: process.env.YC_ENDPOINT || 'https://storage.yandexcloud.net'
  },
  
  // Временные интервалы
  timeouts: {
    playerSearch: 48 * 60 * 60 * 1000,
    teamSearch: 48 * 60 * 60 * 1000,
    scrimSearch: 24 * 60 * 60 * 1000,
    onlineStatus: 5 * 60 * 1000,
  }
};