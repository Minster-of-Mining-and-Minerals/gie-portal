"use strict";

/**
 * Makes the four Geological Research pages (/research/<slug>) editable in the admin.
 * They share the service_pages table, with section = 'research'. Each row starts with the content
 * that was built into the website on 2026-12-26 (frontend/src/lib/gie-sections.ts), so nothing
 * changes on screen until someone edits a page. The content lives in lib/research-pages-2026-12-26.json.
 */

const { v4: uuidv4 } = require("uuid");
const PAGES = require("./lib/research-pages-2026-12-26.json");

module.exports = {
  PAGES,

  async up(queryInterface) {
    const now = new Date();
    for (const page of PAGES) {
      await queryInterface.sequelize.query(
        `INSERT INTO service_pages (service_page_id, section, slug, title, summary, content, sort_order, created_at, updated_at)
         VALUES (:id, 'research', :slug, :title, :summary, :content, :sort, :now, :now)
         ON CONFLICT (section, slug) DO NOTHING;`,
        {
          replacements: {
            id: uuidv4(),
            slug: page.slug,
            title: JSON.stringify(page.title),
            summary: JSON.stringify(page.summary),
            content: JSON.stringify(page.content),
            sort: page.sort_order,
            now,
          },
        },
      );
    }
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(`DELETE FROM service_pages WHERE section = 'research' AND slug IN (:slugs);`, {
      replacements: { slugs: PAGES.map((p) => p.slug) },
    });
  },
};
