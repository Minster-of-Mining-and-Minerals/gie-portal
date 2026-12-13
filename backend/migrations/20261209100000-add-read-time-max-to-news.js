'use strict';

/**
 * Lets editors set a read time range ("3–5 min read") instead of one number.
 * read_time_minutes holds the low end; this holds the high end, or null for one number.
 */
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('news', 'read_time_max_minutes', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('news', 'read_time_max_minutes');
  },
};
