"use strict";

/**
 * Adds the Consultancy page (/services/consultancy) to the admin-managed service pages,
 * with the content of the chosen design (Option 5: photo band, services by department).
 * Sources: Overview GIE and Presentation-Directorate PDFs; staff and years as of 2022.
 * No consultancy contact details exist, so the page has no contact block or request form.
 */

const { v4: uuidv4 } = require("uuid");

const PAGE = {
  slug: "consultancy",
  sort_order: 4,
  title: { en: "Consultancy", am: "የማማከር አገልግሎት" },
  summary: {
    en: "Expert geoscience advice for projects, planning and investment decisions.",
    am: "ለፕሮጀክቶች፣ ለዕቅድና ለኢንቨስትመንት ውሳኔዎች የባለሙያ የጂኦሳይንስ ምክር።",
  },
  content: {
    intro: [
      "The same geologists, geophysicists, geochemists and engineers who map and explore the country work on projects for government, investors and development partners.",
      "The Institute carries out studies, research, consultancy and training, as set out in Proclamation 1263/2021.",
    ],
    highlightsTitle: "What we offer",
    highlights: [],
    details: {
      band: {
        image: { src: "/services/consultancy/volcanic-field.jpg", alt: "Lava field glowing at night in a volcanic area" },
      },
      stats: [
        { value: "≈160", label: "geoscience professionals (2022)" },
        { value: "54+", label: "years of survey experience (2022)" },
        { value: "11", label: "research and laboratory desks" },
      ],
      departments: {
        title: "Services by department",
        intro: "Each study is led by the department that does this work for the Institute's own programmes.",
        items: [
          { title: "Geological Mapping", icon: "map", items: ["Geological mapping at 1:250,000, 1:100,000, 1:50,000 and more detailed scales", "GIS and remote sensing"] },
          { title: "Mineral Exploration", icon: "gem", items: ["Target generation", "Prospect evaluation", "Exploration programme design"] },
          { title: "Geophysics", icon: "wave", items: ["Gravity surveys", "Magnetic surveys", "Electrical surveys"] },
          { title: "Geochemistry", icon: "flask", items: ["Regional and detailed geochemical sampling", "Interpretation of the results"] },
          { title: "Geothermal Resource", icon: "flame", items: ["Surface investigation", "Well testing", "Feasibility support"] },
          {
            title: "Engineering Geology & Geohazards",
            icon: "alert",
            items: ["Site investigation for dams, foundations and irrigation schemes", "Landslide and earthquake studies", "Volcanic hazard studies"],
          },
        ],
      },
      strip: { title: "Training", text: "For professionals and students", icon: "users", items: ["Field geology", "GIS", "Laboratory methods"] },
      links: {
        title: "Also from the Institute",
        items: [
          { title: "Drilling", text: "Exploration, groundwater and geotechnical drilling.", href: "/services/drilling" },
          { title: "Laboratory", text: "Rock, mineral, soil and water analysis.", href: "/services/laboratory" },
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
