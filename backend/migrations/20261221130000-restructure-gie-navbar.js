"use strict";

/**
 * Replace the MoM navbar (Sector ▾ Mining/Geothermal/Petroleum, ASM, Investigating in Ethiopia,
 * Services) with the GIE navbar: Services ▾, Products ▾ and Geological Research ▾.
 * See utils/gieNavbar.js for the menu itself.
 *
 * On a fresh database the routes table is still empty here (the routes seeder runs after the
 * migrations and builds the same GIE menu), so this migration does nothing.
 */

const { GIE_NAVBAR, replaceRoutes } = require("../utils/gieNavbar");

// The menu this migration replaces, restored by `down`.
const MOM_NAVBAR = [
  { path: "/", en: "Home", am: "መነሻ" },
  {
    path: null, en: "Sector", am: "ዘርፍ",
    children: [
      { path: "/mining", en: "Mining", am: "ማዕድን" },
      { path: "/geothermal", en: "Geothermal", am: "ጂኦተርማል" },
      { path: "/petroleum", en: "Petroleum", am: "ነዳጅ" },
    ],
  },
  { path: "/about", en: "About", am: "ስለ እኛ" },
  { path: "/asm", en: "ASM", am: "ASM" },
  { path: "/investigating-in-ethiopia", en: "Investigating in Ethiopia", am: "በኢትዮጵያ ምርመራ" },
  { path: "/services", en: "Services", am: "አገልግሎቶች" },
  { path: "/news", en: "News", am: "ዜና" },
  { path: "/events", en: "Events", am: "ክስተቶች" },
  { path: "/contact", en: "Contact", am: "አግኙን" },
];

async function hasRoutes(queryInterface, transaction) {
  const [rows] = await queryInterface.sequelize.query("SELECT COUNT(*)::int AS n FROM routes", { transaction });
  return rows[0].n > 0;
}

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      if (await hasRoutes(queryInterface, transaction)) {
        await replaceRoutes(queryInterface, GIE_NAVBAR, transaction);
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      if (await hasRoutes(queryInterface, transaction)) {
        await replaceRoutes(queryInterface, MOM_NAVBAR, transaction);
      }
    });
  },
};
