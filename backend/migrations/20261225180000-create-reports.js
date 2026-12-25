"use strict";

/**
 * Reports (/products/reports and /products/reports/:slug).
 *
 * - report_types: the type rail on the list page (Exploration reports, Resource assessments, ...),
 *   each with a short description and a colour key for its tag.
 * - reports: one row per report. The PDF lives in protected storage (backend/storage/reports) and is
 *   reached only through the API: "view" streams it inline, "download" only for open-access reports.
 *   The cover image is an optional attachment; without one the page draws the report's first page.
 *
 * Seeds the four report types the site already names. No reports are seeded: real reports are added
 * from Admin → Reports. Adds reports:read/create/update/delete for the Super Admin role.
 */

const { v4: uuidv4 } = require("uuid");

const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";
const RESOURCE = "reports";
const ACTIONS = ["read", "create", "update", "delete"];

const TYPES = [
  { slug: "exploration-reports", name: "Exploration reports", color: "gold",
    description: "Results of mineral exploration projects." },
  { slug: "resource-assessments", name: "Resource assessments", color: "indigo",
    description: "Evaluations of mineral, groundwater and geothermal resources." },
  { slug: "technical-reports", name: "Technical reports", color: "earth",
    description: "Engineering geology and geohazard investigations." },
  { slug: "annual-reports", name: "Annual reports", color: "dark",
    description: "Summaries of the Institute's yearly activities." },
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
        "report_types",
        {
          type_id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
          slug: { type: Sequelize.STRING(80), allowNull: false, unique: true },
          name: { type: Sequelize.STRING(120), allowNull: false },
          name_am: { type: Sequelize.STRING(120), allowNull: true },
          description: { type: Sequelize.STRING(400), allowNull: true },
          description_am: { type: Sequelize.STRING(400), allowNull: true },
          color: { type: Sequelize.STRING(20), allowNull: false, defaultValue: "gold" },
          sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
          ...ts,
        },
        { transaction: t },
      );

      await queryInterface.createTable(
        "reports",
        {
          report_id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
          slug: { type: Sequelize.STRING(160), allowNull: false, unique: true },
          title: { type: Sequelize.STRING(400), allowNull: false },
          title_am: { type: Sequelize.STRING(400), allowNull: true },
          type_id: {
            type: Sequelize.UUID,
            allowNull: true,
            references: { model: "report_types", key: "type_id" },
            onUpdate: "CASCADE",
            onDelete: "SET NULL",
          },
          area: { type: Sequelize.STRING(200), allowNull: true },
          area_am: { type: Sequelize.STRING(200), allowNull: true },
          region: { type: Sequelize.STRING(80), allowNull: true },
          year: { type: Sequelize.INTEGER, allowNull: true },
          report_number: { type: Sequelize.STRING(60), allowNull: true },
          authors: { type: Sequelize.STRING(500), allowNull: true },
          pages: { type: Sequelize.INTEGER, allowNull: true },
          abstract: { type: Sequelize.TEXT, allowNull: true },
          abstract_am: { type: Sequelize.TEXT, allowNull: true },
          /** The report's chapter list, one heading per line. Optional. */
          contents: { type: Sequelize.TEXT, allowNull: true },
          access_mode: { type: Sequelize.STRING(20), allowNull: false, defaultValue: "open_access" },
          cover_attachment_id: {
            type: Sequelize.UUID,
            allowNull: true,
            references: { model: "attachments", key: "attachment_id" },
            onUpdate: "CASCADE",
            onDelete: "SET NULL",
          },
          cover_path: { type: Sequelize.STRING(400), allowNull: true },
          /** File name inside storage/reports (never a full path). */
          pdf_file: { type: Sequelize.STRING(120), allowNull: true },
          pdf_name: { type: Sequelize.STRING(255), allowNull: true },
          pdf_size: { type: Sequelize.BIGINT, allowNull: true },
          is_published: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
          published_at: { type: Sequelize.DATE, allowNull: true },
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
      await queryInterface.addIndex("reports", ["is_published", "type_id", "year"], { name: "reports_published_type_year", transaction: t });

      const now = new Date();
      await queryInterface.bulkInsert(
        "report_types",
        TYPES.map((ty, i) => ({ type_id: uuidv4(), ...ty, name_am: null, description_am: null, sort_order: i + 1, created_at: now, updated_at: now })),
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
      await queryInterface.dropTable("reports", { transaction: t });
      await queryInterface.dropTable("report_types", { transaction: t });
      await t.commit();
    } catch (err) {
      await t.rollback();
      throw err;
    }
  },
};
