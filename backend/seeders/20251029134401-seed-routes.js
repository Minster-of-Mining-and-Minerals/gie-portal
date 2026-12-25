"use strict";

/** Public navbar routes. The menu is defined in utils/gieNavbar.js. */
const { replaceRoutes } = require("../utils/gieNavbar");

module.exports = {
  async up(queryInterface) {
    await replaceRoutes(queryInterface);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("route_translations", null, {});
    await queryInterface.bulkDelete("routes", null, {});
  },
};
