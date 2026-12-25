"use strict";

/**
 * Remove the Events item from the public navbar: the public /events pages were removed.
 * Events can still be managed in the admin panel. `down` puts the item back between News and
 * Contact.
 */

const { v4: uuidv4 } = require("uuid");

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      const [rows] = await queryInterface.sequelize.query(
        `SELECT route_id FROM routes WHERE path = '/events'`,
        { transaction },
      );
      const ids = rows.map((r) => r.route_id);
      if (!ids.length) return;
      await queryInterface.sequelize.query(`DELETE FROM route_translations WHERE route_id IN (:ids)`, { replacements: { ids }, transaction });
      await queryInterface.sequelize.query(`DELETE FROM routes WHERE route_id IN (:ids)`, { replacements: { ids }, transaction });
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      const [[news]] = await queryInterface.sequelize.query(
        `SELECT "order" FROM routes WHERE path = '/news' AND parent_id IS NULL`,
        { transaction },
      );
      const [[existing]] = await queryInterface.sequelize.query(
        `SELECT COUNT(*)::int AS n FROM routes WHERE path = '/events'`,
        { transaction },
      );
      if (!news || existing.n > 0) return;
      const order = news.order + 1;
      await queryInterface.sequelize.query(
        `UPDATE routes SET "order" = "order" + 1 WHERE parent_id IS NULL AND "order" >= :order`,
        { replacements: { order }, transaction },
      );
      const now = new Date();
      const routeId = uuidv4();
      await queryInterface.bulkInsert("routes", [{
        route_id: routeId, path: "/events", parent_id: null, order,
        is_active: true, show_in_navbar: true, created_at: now, updated_at: now,
      }], { transaction });
      await queryInterface.bulkInsert("route_translations", [
        { route_translation_id: uuidv4(), route_id: routeId, language_code: "en", label: "Events", created_at: now, updated_at: now },
        { route_translation_id: uuidv4(), route_id: routeId, language_code: "am", label: "ክስተቶች", created_at: now, updated_at: now },
      ], { transaction });
    });
  },
};
