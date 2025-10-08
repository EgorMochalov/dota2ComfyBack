// migrations/001-initial-schema.js
'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Все таблицы будут созданы автоматически через sync({ force: false })
    // В продакшене лучше использовать миграции, но для начала sync подойдет
    console.log('Using Sequelize sync for database setup');
  },

  async down(queryInterface, Sequelize) {
    // В продакшене будьте осторожны с down миграциями
    console.log('No down migration for initial setup');
  }
};