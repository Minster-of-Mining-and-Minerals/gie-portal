"use strict";

/**
 * The public navbar of the GIE portal, stored in the `routes` / `route_translations` tables.
 *
 * Used by seeders/20251029134401-seed-routes.js (fresh databases) and by
 * migrations/20261221130000-restructure-gie-navbar.js (existing databases), so both end up with
 * the same menu. After that, admins can edit it under Admin → System → Routes.
 *
 * Paths must match the frontend pages; Services, Products and Geological Research pages are
 * defined in frontend/src/lib/gie-sections.ts.
 *
 * `show: false` keeps a route (and its page) but hides it from the navbar.
 */

const { v4: uuidv4 } = require("uuid");

const GIE_NAVBAR = [
  { path: "/", en: "Home", am: "መነሻ" },
  { path: "/about", en: "About", am: "ስለ እኛ" },
  {
    path: null, en: "Services", am: "አገልግሎቶች",
    children: [
      { path: "/services/drilling", en: "Drilling", am: "ቁፋሮ" },
      { path: "/services/laboratory", en: "Laboratory", am: "ላቦራቶሪ" },
      { path: "/services/geoscience-data", en: "Geoscience Data", am: "የጂኦሳይንስ መረጃ" },
      { path: "/services/consultancy", en: "Consultancy", am: "የማማከር አገልግሎት" },
    ],
  },
  {
    path: null, en: "Products", am: "ምርቶች",
    children: [
      { path: "/products/publications", en: "Publications", am: "ህትመቶች" },
      { path: "/products/geological-maps", en: "Geological Maps", am: "የጂኦሎጂ ካርታዎች" },
      { path: "/products/reports", en: "Reports", am: "ሪፖርቶች" },
    ],
  },
  {
    path: null, en: "Geological Research", am: "የጂኦሎጂ ምርምር",
    children: [
      { path: "/research/geological-mapping", en: "Geological Mapping", am: "የጂኦሎጂ ካርታ ሥራ" },
      { path: "/research/mineral-exploration", en: "Mineral Exploration", am: "የማዕድን ፍለጋ" },
      { path: "/research/geophysics", en: "Geophysics", am: "ጂኦፊዚክስ" },
      { path: "/research/geochemistry", en: "Geochemistry", am: "ጂኦኬሚስትሪ" },
      { path: "/research/hydrogeology", en: "Hydrogeology", am: "ሀይድሮጂኦሎጂ" },
      { path: "/research/engineering-geology-geohazards", en: "Engineering Geology & Geohazards", am: "ኢንጂነሪንግ ጂኦሎጂና የጂኦ አደጋዎች" },
    ],
  },
  { path: "/news", en: "News", am: "ዜና" },
  { path: "/contact", en: "Contact", am: "አግኙን" },

  // Pages inherited from the MoM site: kept, but hidden from the navbar.
  { path: "/services", en: "Services Overview", am: "የአገልግሎቶች አጠቃላይ እይታ", show: false },
  { path: "/mining", en: "Mining", am: "ማዕድን", show: false },
  { path: "/geothermal", en: "Geothermal", am: "ጂኦተርማል", show: false },
  { path: "/petroleum", en: "Petroleum", am: "ነዳጅ", show: false },
  { path: "/asm", en: "ASM", am: "ASM", show: false },
  { path: "/investigating-in-ethiopia", en: "Investigating in Ethiopia", am: "በኢትዮጵያ ምርመራ", show: false },
];

/** Replace every route and translation with `definition`. */
async function replaceRoutes(queryInterface, definition = GIE_NAVBAR, transaction) {
  const now = new Date();
  const routes = [];
  const translations = [];

  const add = (item, order, parentId) => {
    const routeId = uuidv4();
    routes.push({
      route_id: routeId,
      path: item.path,
      parent_id: parentId,
      order,
      is_active: true,
      show_in_navbar: item.show !== false,
      created_at: now,
      updated_at: now,
    });
    for (const lang of ["en", "am"]) {
      translations.push({
        route_translation_id: uuidv4(),
        route_id: routeId,
        language_code: lang,
        label: item[lang],
        created_at: now,
        updated_at: now,
      });
    }
    (item.children || []).forEach((child, i) => add(child, i + 1, routeId));
  };
  definition.forEach((item, i) => add(item, i + 1, null));

  await queryInterface.bulkDelete("route_translations", null, { transaction });
  await queryInterface.bulkDelete("routes", null, { transaction });
  // parents first, so parent_id references exist
  await queryInterface.bulkInsert("routes", routes.filter((r) => !r.parent_id), { transaction });
  await queryInterface.bulkInsert("routes", routes.filter((r) => r.parent_id), { transaction });
  await queryInterface.bulkInsert("route_translations", translations, { transaction });
}

module.exports = { GIE_NAVBAR, replaceRoutes };
