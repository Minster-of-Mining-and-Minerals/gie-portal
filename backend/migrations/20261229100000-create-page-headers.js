"use strict";

/**
 * Admin-editable page headers: the big title and the line under it on pages whose body is
 * not managed by Service pages (About, the three Products pages, News and the Contact tabs).
 *
 * One row per header, keyed by a fixed page_key the website asks for. Title and summary are
 * bilingual ({ en, am }); an empty Amharic value falls back to the English one on the website.
 * Each row starts with the wording that was built into the website on 2026-12-29, so nothing
 * changes on screen until someone edits a header. News and Contact had no Amharic text then,
 * so their Amharic fields start empty.
 *
 * Adds the page_headers:read / page_headers:update permissions for the Super Admin role.
 */

const { v4: uuidv4 } = require("uuid");

const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";
const RESOURCE = "page_headers";
const ACTIONS = ["read", "update"];

const HEADERS = [
  {
    page_key: "about",
    sort_order: 1,
    title: { en: "About GIE", am: "ስለ ኢንስቲትዩቱ" },
    summary: { en: "The national institution for Ethiopia's geology, since 1968.", am: "ከ1968 ጀምሮ የኢትዮጵያ የጂኦሎጂ ብሔራዊ ተቋም።" },
  },
  {
    page_key: "publications",
    sort_order: 2,
    title: { en: "Publications", am: "ህትመቶች" },
    summary: {
      en: "Bulletins, memoirs and scientific papers on the geology of Ethiopia.",
      am: "ስለ ኢትዮጵያ ጂኦሎጂ የተዘጋጁ ቡለቲኖች፣ መጣጥፎችና ሳይንሳዊ ጽሑፎች።",
    },
  },
  {
    page_key: "geological-maps",
    sort_order: 3,
    title: { en: "Geological Maps", am: "የጂኦሎጂ ካርታዎች" },
    summary: {
      en: "Geological, geophysical and thematic maps at national and regional scales.",
      am: "በሀገር አቀፍና በክልል ደረጃ የተዘጋጁ የጂኦሎጂ፣ የጂኦፊዚክስና ጭብጥ ተኮር ካርታዎች።",
    },
  },
  {
    page_key: "reports",
    sort_order: 4,
    title: { en: "Reports", am: "ሪፖርቶች" },
    summary: {
      en: "Exploration, assessment and technical reports from Institute projects.",
      am: "ከኢንስቲትዩቱ ፕሮጀክቶች የተገኙ የፍለጋ፣ የግምገማና የቴክኒክ ሪፖርቶች።",
    },
  },
  {
    page_key: "news",
    sort_order: 5,
    title: { en: "News", am: "" },
    summary: { en: "News and updates from the Geological Institute of Ethiopia", am: "" },
  },
  {
    page_key: "contact",
    sort_order: 6,
    title: { en: "Federal Office", am: "" },
    summary: { en: "Contact us for more information", am: "" },
  },
  {
    page_key: "contact-regional-offices",
    sort_order: 7,
    title: { en: "Regional Offices", am: "" },
    summary: { en: "Contact us for more information", am: "" },
  },
  {
    page_key: "contact-tenders-and-vacancies",
    sort_order: 8,
    title: { en: "Tenders and Vacancies", am: "" },
    summary: { en: "Contact us for more information", am: "" },
  },
];

module.exports = {
  HEADERS,

  async up(queryInterface, Sequelize) {
    const t = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.createTable(
        "page_headers",
        {
          page_key: { type: Sequelize.STRING(60), primaryKey: true, allowNull: false },
          title: { type: Sequelize.JSONB, allowNull: false },
          summary: { type: Sequelize.JSONB, allowNull: false },
          sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
          updated_by: {
            type: Sequelize.UUID,
            allowNull: true,
            references: { model: "users", key: "user_id" },
            onUpdate: "CASCADE",
            onDelete: "SET NULL",
          },
          created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
          updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
        },
        { transaction: t },
      );

      const now = new Date();
      await queryInterface.bulkInsert(
        "page_headers",
        HEADERS.map((h) => ({
          page_key: h.page_key,
          title: JSON.stringify(h.title),
          summary: JSON.stringify(h.summary),
          sort_order: h.sort_order,
          created_at: now,
          updated_at: now,
        })),
        { transaction: t },
      );

      // Permissions, linked to Super Admin when that role exists (idempotent).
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
      await queryInterface.dropTable("page_headers", { transaction: t });
      await t.commit();
    } catch (err) {
      await t.rollback();
      throw err;
    }
  },
};
