// services/yandexCloudService.js - НОВЫЙ ФАЙЛ
const AWS = require('aws-sdk');
const multer = require('multer');
const multerS3 = require('multer-s3');
const config = require('../config/config');
const redisClient = require('../config/redis');

// Настройка S3 клиента для Yandex Cloud
const s3 = new AWS.S3({
  endpoint: config.yandexCloud.endpoint,
  region: config.yandexCloud.region,
  accessKeyId: config.yandexCloud.accessKeyId,
  secretAccessKey: config.yandexCloud.secretAccessKey,
  s3ForcePathStyle: true,
  signatureVersion: 'v4'
});

class YandexCloudService {
  constructor() {
    this.s3 = s3;
    this.bucket = config.yandexCloud.bucket;
    this.upload = this.initMulter();
  }

  initMulter() {
    const s3Storage = multerS3({
      s3: this.s3,
      bucket: this.bucket,
      metadata: (req, file, cb) => {
        cb(null, { fieldName: file.fieldname });
      },
      key: (req, file, cb) => {
        const folder = req.uploadFolder || 'general';
        const filename = this.generateFileName(file.originalname);
        const key = `dota2-finder/${folder}/${filename}`;
        cb(null, key);
      },
      contentType: multerS3.AUTO_CONTENT_TYPE
    });

    return multer({
      storage: s3Storage,
      limits: {
        fileSize: config.upload.maxFileSize
      },
      fileFilter: (req, file, cb) => {
        if (this.isValidImageType(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.'));
        }
      }
    });
  }

  generateFileName(originalName) {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    const extension = this.getFileExtension(originalName);
    return `${timestamp}_${random}${extension}`;
  }

  getFileExtension(filename) {
    return filename.slice((filename.lastIndexOf('.') - 1 >>> 0) + 2).toLowerCase();
  }

  isValidImageType(mimetype) {
    return config.upload.allowedMimeTypes.includes(mimetype);
  }

  // Генерация URL для файла
  getFileUrl(key) {
    return `https://${this.bucket}.storage.yandexcloud.net/${key}`;
  }

  // Загрузка аватарки пользователя
  async uploadUserAvatar(userId, file) {
    try {
      const { User } = require('../models');
      const user = await User.findByPk(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Удаляем старый аватар если есть
      if (user.avatar_url) {
        await this.deleteFile(user.avatar_url);
      }

      const avatarUrl = this.getFileUrl(file.key);
      await user.update({ avatar_url: avatarUrl });

      // Инвалидируем кэш
      await redisClient.del(`user:${userId}`);

      return avatarUrl;
    } catch (error) {
      throw error;
    }
  }

  // Загрузка аватарки команды
  async uploadTeamAvatar(teamId, file, captainId) {
    try {
      const { Team } = require('../models');
      const team = await Team.findByPk(teamId);
      if (!team) {
        throw new Error('Team not found');
      }

      // Проверяем права
      if (team.captain_id !== captainId) {
        throw new Error('Only team captain can upload team avatar');
      }

      // Удаляем старый аватар если есть
      if (team.avatar_url) {
        await this.deleteFile(team.avatar_url);
      }

      const avatarUrl = this.getFileUrl(file.key);
      await team.update({ avatar_url: avatarUrl });

      // Инвалидируем кэш
      await redisClient.del(`team:${teamId}`);

      return avatarUrl;
    } catch (error) {
      throw error;
    }
  }

  // Удаление файла
  async deleteFile(fileUrl) {
    try {
      // Извлекаем ключ из URL
      const key = this.extractKeyFromUrl(fileUrl);
      if (!key) return;

      const params = {
        Bucket: this.bucket,
        Key: key
      };

      await this.s3.deleteObject(params).promise();
      console.log(`File deleted: ${key}`);
    } catch (error) {
      console.error('Error deleting file from Yandex Cloud:', error);
      // Не выбрасываем ошибку, чтобы не ломать основной flow
    }
  }

  extractKeyFromUrl(url) {
    if (!url) return null;
    
    try {
      const urlObj = new URL(url);
      // URL выглядит как: https://bucket-name.storage.yandexcloud.net/key
      return urlObj.pathname.substring(1); // Убираем первый слеш
    } catch (error) {
      console.error('Error extracting key from URL:', error);
      return null;
    }
  }

  // Получение middleware для загрузки одного файла
  getSingleUploadMiddleware(fieldName = 'avatar', folder = 'general') {
    return (req, res, next) => {
      req.uploadFolder = folder;
      this.upload.single(fieldName)(req, res, next);
    };
  }

  // Middleware для обработки ошибок загрузки
  handleUploadError(err, req, res, next) {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          error: 'File too large',
          message: 'File size must be less than 5MB'
        });
      }
      
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({
          error: 'Invalid file',
          message: 'Unexpected file field'
        });
      }
    }
    
    if (err.message.includes('Invalid file type')) {
      return res.status(400).json({
        error: 'Invalid file type',
        message: 'Only JPEG, PNG, and WebP images are allowed'
      });
    }

    next(err);
  }

  // Проверка подключения к Yandex Cloud
  async testConnection() {
    try {
      await this.s3.listBuckets().promise();
      console.log('✅ Yandex Cloud Object Storage connection successful');
      return true;
    } catch (error) {
      console.error('❌ Yandex Cloud Object Storage connection failed:', error);
      return false;
    }
  }
}

module.exports = new YandexCloudService();