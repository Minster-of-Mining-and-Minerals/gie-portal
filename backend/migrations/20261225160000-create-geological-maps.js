"use strict";

/**
 * Geological maps catalogue (/products/geological-maps).
 *
 * - map_types: the tabs on the page (Geological, Hydrogeological, ...), each with a short description
 *   and a "style" that picks the drawn thumbnail used until a scan is uploaded.
 * - geo_maps: one row per map or map series. The PDF lives in protected storage (backend/storage/maps)
 *   and is reached only through the API. A map with no PDF is still listed, with "How to request".
 *   One map can be marked as the sheet index; the page links to it in its own band.
 *
 * Seeds the six map types and the seven maps the Institute's own figures describe (coverage as of 2022,
 * from the Overview GIE and Directorate presentations). No PDFs: they are uploaded from Admin → Geological maps.
 * Adds maps:read/create/update/delete for the Super Admin role.
 */

const { v4: uuidv4 } = require("uuid");

const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";
const RESOURCE = "maps";
const ACTIONS = ["read", "create", "update", "delete"];

const TYPES = [
  { slug: "geological", name: "Geological maps", style: "geology",
    description: "Rock units and their ages, and the faults and folds that cut them." },
  { slug: "hydrogeological", name: "Hydrogeological maps", style: "hydro",
    description: "Aquifers, groundwater potential, springs and boreholes." },
  { slug: "engineering-geology-geohazard", name: "Engineering geology and geohazard maps", style: "hazard",
    description: "Ground conditions for building, and areas at risk from landslides, earthquakes and volcanic activity." },
  { slug: "geophysical", name: "Geophysical maps", style: "geophys",
    description: "Changes in gravity, magnetism and natural radioactivity that show the geology below the surface." },
  { slug: "geochemical", name: "Geochemical maps", style: "geochem",
    description: "Element concentrations in soils and stream sediments, used to find mineralized ground." },
  { slug: "mineral-resource", name: "Mineral resource maps", style: "mineral",
    description: "Known mineral occurrences and deposits." },
];

// [type slug, map slug, title, scale, coverage, edition]
const MAPS = [
  ["geological", "geological-map-of-ethiopia", "Geological Map of Ethiopia", "1:2,000,000", "Whole country", "2nd edition 1996 (1st edition 1973)"],
  ["geological", "geological-map-sheets-250k", "Geological map sheets", "1:250,000", "100% of the country (2022)", null],
  ["geological", "detailed-geological-sheets", "Detailed geological sheets", "1:100,000 and 1:50,000", "Selected areas", null],
  ["hydrogeological", "hydrogeological-map-sheets-250k", "Hydrogeological map sheets", "1:250,000", "100% of the country (2022)", null],
  ["engineering-geology-geohazard", "engineering-geology-geohazard-sheets-250k", "Engineering geology and geohazard sheets", "1:250,000", "Over 60% of the country (2022)", null],
  ["geophysical", "gravity-map-of-ethiopia", "Gravity map of Ethiopia", "1:500,000", "Whole country", null],
  ["geophysical", "airborne-geophysical-maps", "Airborne geophysical maps", null, "About 30% of the country (2022)", null],
];

module.exports = {
  async up(queryInterface, Sequelize) {
    const t = await queryInterface.sequelize.transaction();
    try {
      const ts = {
        created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
        updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
      };

      await queryInterface.createTable(
        "map_types",
        {
          type_id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
          slug: { type: Sequelize.STRING(80), allowNull: false, unique: true },
          name: { type: Sequelize.STRING(120), allowNull: false },
          name_am: { type: Sequelize.STRING(120), allowNull: true },
          description: { type: Sequelize.STRING(400), allowNull: true },
          description_am: { type: Sequelize.STRING(400), allowNull: true },
          style: { type: Sequelize.STRING(20), allowNull: false, defaultValue: "geology" },
          sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
          ...ts,
        },
        { transaction: t },
      );

      await queryInterface.createTable(
        "geo_maps",
        {
          map_id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
          slug: { type: Sequelize.STRING(160), allowNull: false, unique: true },
          title: { type: Sequelize.STRING(300), allowNull: false },
          title_am: { type: Sequelize.STRING(300), allowNull: true },
          type_id: {
            type: Sequelize.UUID,
            allowNull: true,
            references: { model: "map_types", key: "type_id" },
            onUpdate: "CASCADE",
            onDelete: "SET NULL",
          },
          scale: { type: Sequelize.STRING(80), allowNull: true },
          coverage: { type: Sequelize.STRING(200), allowNull: true },
          coverage_am: { type: Sequelize.STRING(200), allowNull: true },
          edition: { type: Sequelize.STRING(200), allowNull: true },
          access_mode: { type: Sequelize.STRING(20), allowNull: false, defaultValue: "open_access" },
          thumb_attachment_id: {
            type: Sequelize.UUID,
            allowNull: true,
            references: { model: "attachments", key: "attachment_id" },
            onUpdate: "CASCADE",
            onDelete: "SET NULL",
          },
          thumb_path: { type: Sequelize.STRING(400), allowNull: true },
          /** File name inside storage/maps (never a full path). */
          pdf_file: { type: Sequelize.STRING(120), allowNull: true },
          pdf_name: { type: Sequelize.STRING(255), allowNull: true },
          pdf_size: { type: Sequelize.BIGINT, allowNull: true },
          is_sheet_index: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
          is_published: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
          published_at: { type: Sequelize.DATE, allowNull: true },
          sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
          views_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
          downloads_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
          updated_by: {
            type: Sequelize.UUID,
            allowNull: true,
            references: { model: "users", key: "user_id" },
            onUpdate: "CASCADE",
            onDelete: "SET NULL",
          },
          ...ts,
        },
        { transaction: t },
      );
      await queryInterface.addIndex("geo_maps", ["is_published", "type_id", "sort_order"], { name: "geo_maps_published_type", transaction: t });

      const now = new Date();
      const typeIds = {};
      await queryInterface.bulkInsert(
        "map_types",
        TYPES.map((ty, i) => {
          typeIds[ty.slug] = uuidv4();
          return { type_id: typeIds[ty.slug], ...ty, name_am: null, description_am: null, sort_order: i + 1, created_at: now, updated_at: now };
        }),
        { transaction: t },
      );
      await queryInterface.bulkInsert(
        "geo_maps",
        MAPS.map(([type, slug, title, scale, coverage, edition], i) => ({
          map_id: uuidv4(), slug, title, title_am: null, type_id: typeIds[type], scale, coverage, coverage_am: null, edition,
          access_mode: "open_access", is_sheet_index: false, is_published: true, published_at: now, sort_order: i + 1,
          views_count: 0, downloads_count: 0, created_at: now, updated_at: now,
        })),
        { transaction: t },
      );

      for (const action of ACTIONS) {
        await queryInterface.sequelize.query(
          `INSERT INTO permissions (permission_id, resource, action, is_active, created_at, updated_at)
           VALUES (:id, :resource, :action, true, :now, :now)
           ON CONFLICT (resource, action) DO NOTHING;`,
          { replacements: { id: uuidv4(), resource: RESOURCE, action, now }, transaction: t },
        );
        await queryInterface.sequelize.query(
          `INSERT INTO role_permissions (role_permission_id, role_id, permission_id, is_active, created_at, updated_at)
           SELECT :rpId, r.role_id, p.permission_id, true, :now, :now
           FROM permissions p JOIN roles r ON r.role_id = :roleId
           WHERE p.resource = :resource AND p.action = :action
             AND NOT EXISTS (
               SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.role_id AND rp.permission_id = p.permission_id
             );`,
          { replacements: { rpId: uuidv4(), roleId: SUPER_ADMIN_ROLE_ID, resource: RESOURCE, action, now }, transaction: t },
        );
      }

      await t.commit();
    } catch (err) {
      await t.rollback();
      throw err;
    }
  },

  async down(queryInterface) {
    const t = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.sequelize.query(
        `DELETE FROM role_permissions WHERE permission_id IN (SELECT permission_id FROM permissions WHERE resource = :resource);`,
        { replacements: { resource: RESOURCE }, transaction: t },
      );
      await queryInterface.sequelize.query(`DELETE FROM permissions WHERE resource = :resource;`, {
        replacements: { resource: RESOURCE },
        transaction: t,
      });
      await queryInterface.dropTable("geo_maps", { transaction: t });
      await queryInterface.dropTable("map_types", { transaction: t });
      await t.commit();
    } catch (err) {
      await t.rollback();
      throw err;
    }
  },
};
