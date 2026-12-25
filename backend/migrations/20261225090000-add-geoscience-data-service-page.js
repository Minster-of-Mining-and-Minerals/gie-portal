"use strict";

/**
 * Adds the Geoscience Data page (/services/geoscience-data) to the admin-managed service pages,
 * with the content of the chosen design (Option 4: map series by scale).
 * Sources: Overview GIE and Presentation-Directorate PDFs; map coverage as of 2022.
 */

const { v4: uuidv4 } = require("uuid");

const PAGE = {
  slug: "geoscience-data",
  sort_order: 3,
  title: { en: "Geoscience Data", am: "የጂኦሳይንስ መረጃ" },
  summary: {
    en: "Access to the national archive of geological, geophysical and geochemical data.",
    am: "የጂኦሎጂ፣ የጂኦፊዚክስና የጂኦኬሚስትሪ መረጃዎችን የያዘውን ብሔራዊ የመረጃ ማዕከል ተደራሽ ማድረግ።",
  },
  content: {
    intro: [
      "The Institute manages Ethiopia's national geoscience data: the results of decades of mapping, exploration and research since 1968.",
      "The Geoscience Information desk (GIS and remote sensing) acquires, organizes, archives and shares this digital and analogue data with investors, researchers, planners and the public.",
    ],
    highlightsTitle: "What we offer",
    highlights: [
      { title: "Digital data", text: "Geological, geophysical and geochemical datasets in GIS formats." },
      { title: "Data requests", text: "Custom data packages for specific areas or commodities." },
      { title: "Archive and library", text: "Access to historical reports, maps and records." },
      { title: "Data standards", text: "Guidance on submitting exploration data to the national archive." },
    ],
    details: {
      introFigure: {
        src: "/services/geoscience-data/terrain-map.png",
        alt: "Colour terrain map of Ethiopia",
        caption: "Ethiopia, the area the national map series covers",
      },
      steps: {
        title: "From the national map to detailed sheets",
        intro: "The map series at each scale, from the whole country on one sheet to detailed areas.",
        items: [
          { label: "1:2,000,000", entries: [{ title: "Geological Map of Ethiopia", text: "Whole country; 1st ed. 1973, 2nd ed. 1996" }] },
          { label: "1:500,000", entries: [{ title: "Gravity map", text: "Whole country" }] },
          {
            label: "1:250,000",
            entries: [
              { title: "Geological and hydrogeological sheets", text: "100% of the country" },
              { title: "Engineering geology and geohazard sheets", text: "Over 60% of the country" },
            ],
          },
          { label: "1:100,000 and 1:50,000", entries: [{ title: "Detailed geological sheets", text: "Selected areas" }] },
        ],
      },
      callout: {
        title: "Beyond the maps",
        image: { src: "/services/geoscience-data/canyon-field.jpg", alt: "Field vehicle in a rocky canyon" },
        items: [
          { title: "Airborne geophysical data", text: "covering 30% of the country", icon: "wave" },
          { title: "Geochemical data", text: "in GIS formats", icon: "flask" },
          { title: "Project reports", text: "from mapping and exploration since 1968", icon: "file" },
        ],
      },
      audience: {
        title: "Who uses the data",
        items: [
          "Investors and exploration companies",
          "Researchers and universities",
          "Planners and engineers",
          "Government bodies",
          "The public",
        ],
      },
    },
  },
};

module.exports = {
  PAGE,

  async up(queryInterface) {
    const now = new Date();
    await queryInterface.sequelize.query(
      `INSERT INTO service_pages (service_page_id, section, slug, title, summary, content, sort_order, created_at, updated_at)
       VALUES (:id, 'services', :slug, :title, :summary, :content, :sort, :now, :now)
       ON CONFLICT (section, slug) DO NOTHING;`,
      {
        replacements: {
          id: uuidv4(),
          slug: PAGE.slug,
          title: JSON.stringify(PAGE.title),
          summary: JSON.stringify(PAGE.summary),
          content: JSON.stringify(PAGE.content),
          sort: PAGE.sort_order,
          now,
        },
      },
    );
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(`DELETE FROM service_pages WHERE section = 'services' AND slug = :slug;`, {
      replacements: { slug: PAGE.slug },
    });
  },
};
