'use strict';

/**
 * Lets the admin choose the order of gemstones on the public Gemstones page
 * (and of sub-classes within a gemstone). Existing rows keep the order they
 * have today: newest first within each family.
 */
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('gamestones', 'sort_order', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
    await queryInterface.sequelize.query(`
      UPDATE gamestones g SET sort_order = r.n
      FROM (
        SELECT gamestone_id,
               ROW_NUMBER() OVER (PARTITION BY parent_id ORDER BY created_at DESC) - 1 AS n
        FROM gamestones
      ) r
      WHERE g.gamestone_id = r.gamestone_id
    `);
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('gamestones', 'sort_order');
  },
};
