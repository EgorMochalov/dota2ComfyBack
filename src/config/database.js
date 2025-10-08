// config/database.js
require('dotenv').config();

const getDatabaseConfig = () => {
  // Если есть DATABASE_URL (от Railway), используем его
  if (process.env.DATABASE_URL) {
    return {
      url: process.env.DATABASE_URL,
      dialect: 'postgres',
      dialectOptions: process.env.NODE_ENV === 'production' ? {
        ssl: {
          require: true,
          rejectUnauthorized: false
        }
      } : {},
      logging: false
    };
  }

  // Локальная разработка
  return {
    username: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'dota2_teammate_finder_dev',
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    dialect: 'postgres',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
  };
};

module.exports = {
  development: getDatabaseConfig(),
  test: getDatabaseConfig(),
  production: getDatabaseConfig()
};