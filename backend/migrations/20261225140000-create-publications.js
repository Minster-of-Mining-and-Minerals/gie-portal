"use strict";

/**
 * Publications library (/products/publications).
 *
 * - publication_categories: the series a publication belongs to (Bulletins, Memoirs, ...).
 * - publications: one row per title. The PDF lives in protected storage (backend/storage/publications)
 *   and is only reachable through the API: "view" streams it inline, "download" only for open-access titles.
 *   The cover image is an ordinary attachment.
 *
 * Seeds the four series the site already names. No publications are seeded: real titles are added
 * from Admin → Publications. Adds publications:read/create/update/delete for the Super Admin role.
 */

const { v4: uuidv4 } = require("uuid");

const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";
const RESOURCE = "publications";
const ACTIONS = ["read", "create", "update", "delete"];

const CATEGORIES = [
  { slug: "bulletins", name: "Bulletins", sort_order: 1 },
  { slug: "memoirs", name: "Memoirs", sort_order: 2 },
  { slug: "explanatory-notes", name: "Explanatory notes", sort_order: 3 },
  { slug: "scientific-papers", name: "Scientific papers", sort_order: 4 },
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
        "publication_categories",
        {
          category_id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
          slug: { type: Sequelize.STRING(80), allowNull: false, unique: true },
          name: { type: Sequelize.STRING(120), allowNull: false },
          name_am: { type: Sequelize.STRING(120), allowNull: true },
          sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
          ...ts,
        },
        { transaction: t },
      );

      await queryInterface.createTable(
        "publications",
        {
          publication_id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
          slug: { type: Sequelize.STRING(160), allowNull: false, unique: true },
          title: { type: Sequelize.STRING(300), allowNull: false },
          title_am: { type: Sequelize.STRING(300), allowNull: true },
          summary: { type: Sequelize.TEXT, allowNull: true },
          summary_am: { type: Sequelize.TEXT, allowNull: true },
          category_id: {
            type: Sequelize.UUID,
            allowNull: true,
            references: { model: "publication_categories", key: "category_id" },
            onUpdate: "CASCADE",
            onDelete: "SET NULL",
          },
          year: { type: Sequelize.INTEGER, allowNull: true },
          page_count: { type: Sequelize.INTEGER, allowNull: true },
          language: { type: Sequelize.STRING(10), allowNull: false, defaultValue: "en" },
          authors: { type: Sequelize.STRING(300), allowNull: true },
          reference_number: { type: Sequelize.STRING(80), allowNull: true },
          access_mode: { type: Sequelize.STRING(20), allowNull: false, defaultValue: "open_access" },
          cover_attachment_id: {
            type: Sequelize.UUID,
            allowNull: true,
            references: { model: "attachments", key: "attachment_id" },
            onUpdate: "CASCADE",
            onDelete: "SET NULL",
          },
          cover_path: { type: Sequelize.STRING(400), allowNull: true },
          /** File name inside storage/publications (never a full path). */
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
      await queryInterface.addIndex("publications", ["is_published", "year"], { name: "publications_published_year", transaction: t });
      await queryInterface.addIndex("publications", ["category_id"], { name: "publications_category", transaction: t });

      const now = new Date();
      await queryInterface.bulkInsert(
        "publication_categories",
        CATEGORIES.map((c) => ({ category_id: uuidv4(), ...c, name_am: null, created_at: now, updated_at: now })),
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
      await queryInterface.dropTable("publications", { transaction: t });
      await queryInterface.dropTable("publication_categories", { transaction: t });
      await t.commit();
    } catch (err) {
      await t.rollback();
      throw err;
    }
  },
};
