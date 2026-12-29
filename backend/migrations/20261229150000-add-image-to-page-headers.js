"use strict";

/**
 * Photo shown through the title of a page header: { src, attachment_id }, or null for the
 * photo built into the website. Services and Research pages keep theirs in
 * service_pages.content.headerImage, which needs no column.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("page_headers", "image", { type: Sequelize.JSONB, allowNull: true });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("page_headers", "image");
  },
};
