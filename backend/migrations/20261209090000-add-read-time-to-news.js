'use strict';

/**
 * Lets editors set an article's read time by hand ("5 min read").
 * Empty means the site works it out from the length of the text.
 */
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('news', 'read_time_minutes', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('news', 'read_time_minutes');
  },
};
