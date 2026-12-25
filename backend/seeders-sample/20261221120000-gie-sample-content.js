"use strict";

/**
 * GIE sample content — for local development and demos only.
 *
 * Fills the public site of an empty gie_portal database with placeholder Geological Institute of
 * Ethiopia content: hero slides, home cards, services, background, mission/vision/values,
 * leadership structure, news, events, a tender, a vacancy, footer, social links and contact.
 *
 * Kept out of seeders/ on purpose so `npm run seed` (and production) never loads it.
 *   npm run seed:sample        load (re-running replaces the sample rows)
 *   npm run seed:sample:undo   remove every sample row and its image files
 *
 * Everything marked "placeholder" (names, phone, email, social URLs) must be replaced with real
 * GIE details through the admin panel before going live.
 */

const fs = require("fs");
const path = require("path");
const { processImage } = require("../utils/imageProcessor");

const ADMIN_USER_ID = "00000000-0000-4000-8000-000000000001";
const IMAGES = path.join(__dirname, "images");

// Fixed ids so the seeder can be re-run and undone precisely.
const id = (n) => `a1e00000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const IMG = {
  canyon: { id: id(1), file: "geology-canyon.jpg" },
  minerals: { id: id(2), file: "mineral-samples.jpg" },
  volcanic: { id: id(3), file: "volcanic-field.jpg" },
  geoMap: { id: id(4), file: "ethiopia-geology-map.png" },
  ethMap: { id: id(5), file: "ethiopia-map.jpg" },
  field: { id: id(6), file: "field-operations.jpg" },
  night: { id: id(7), file: "night-fieldwork.jpg" },
  logo: { id: id(8), file: "gie-logo.png" },
};

const P = (...paras) => paras.map((t) => `<p>${t}</p>`).join("");

const TABLES_BY_ID = [
  // children before parents
  ["news_tags", "news_tag_id"],
  ["news_attachments", "news_attachment_id"],
  ["event_attachments", "event_attachment_id"],
  ["background_attachments", "background_attachment_id"],
  ["core_values", "value_id"],
  ["strategy_sections", "section_id"],
  ["footer_sections", "footer_section_id"],
  ["news", "news_id"],
  ["tags", "tag_id"],
  ["events", "event_id"],
  ["event_categories", "event_category_id"],
  ["strategies", "strategy_id"],
  ["backgrounds", "background_id"],
  ["footers", "footer_id"],
  ["sliders", "slider_id"],
  ["cards", "card_id"],
  ["services", "service_id"],
  ["social_medias", "social_media_id"],
  ["federal_office_contacts", "federal_office_id"],
  ["tenders", "tender_id"],
  ["vacancies", "vacancy_id"],
  ["attachments", "attachment_id"],
];

async function removeSample(queryInterface) {
  const sampleIds = Array.from({ length: 200 }, (_, i) => id(i + 1));
  // leadership references itself: delete children first
  await queryInterface.sequelize.query(
    `DELETE FROM leadership WHERE leadership_id IN (:ids) AND parent_id IS NOT NULL`,
    { replacements: { ids: sampleIds } },
  );
  await queryInterface.sequelize.query(`DELETE FROM leadership WHERE leadership_id IN (:ids)`, {
    replacements: { ids: sampleIds },
  });
  for (const [table, col] of TABLES_BY_ID) {
    await queryInterface.sequelize.query(`DELETE FROM ${table} WHERE ${col} IN (:ids)`, {
      replacements: { ids: sampleIds },
    });
  }
  for (const img of Object.values(IMG)) {
    fs.rmSync(path.join("uploads", "attachments", img.id), { recursive: true, force: true });
  }
}

module.exports = {
  async up(queryInterface) {
    await removeSample(queryInterface);
    const now = new Date();
    const days = (n) => new Date(now.getTime() + n * 86400000);
    const date = (n) => days(n).toISOString().slice(0, 10);

    // ---------- images → attachments (same pipeline as an admin upload) ----------
    const attachments = [];
    for (const img of Object.values(IMG)) {
      const processed = await processImage(path.join(IMAGES, img.file), img.id, img.file);
      attachments.push({ attachment_id: img.id, ...processed, uploaded_by: ADMIN_USER_ID, created_at: now });
    }
    await queryInterface.bulkInsert("attachments", attachments);

    // ---------- home: hero slides ----------
    await queryInterface.bulkInsert("sliders", [
      {
        slider_id: id(20), order: 1, attachment_id: IMG.canyon.id,
        title: "Understanding the ground beneath Ethiopia",
        description: "The Geological Institute of Ethiopia maps, studies and documents the country's geology to support safe, informed development.",
        button_name: "About GIE", button_url: "/about", button2_name: "Our services", button2_url: "/services",
        created_at: now, updated_at: now,
      },
      {
        slider_id: id(21), order: 2, attachment_id: IMG.minerals.id,
        title: "Geoscience data for investors and researchers",
        description: "Geological maps, reports and laboratory results that help investors, researchers and planners make decisions.",
        button_name: "Geological maps", button_url: "/products/geological-maps", button2_name: "Contact us", button2_url: "/contact",
        created_at: now, updated_at: now,
      },
      {
        slider_id: id(22), order: 3, attachment_id: IMG.volcanic.id,
        title: "Monitoring geohazards along the Rift",
        description: "Studying volcanic, seismic and geothermal activity to reduce risk and support renewable energy.",
        button_name: "Geohazard research", button_url: "/research/engineering-geology-geohazards", button2_name: "Latest news", button2_url: "/news",
        created_at: now, updated_at: now,
      },
    ]);

    // ---------- home: feature cards ----------
    await queryInterface.bulkInsert("cards", [
      { card_id: id(25), attachment_id: IMG.geoMap.id, title: "Geological mapping", description: "Systematic geological, geophysical and geochemical mapping of the country at regional and detailed scales.", button_name: "Learn more", button_url: "/research/geological-mapping", created_at: now, updated_at: now },
      { card_id: id(26), attachment_id: IMG.minerals.id, title: "Laboratory services", description: "Rock, mineral, soil and water analysis for exploration companies, researchers and public institutions.", button_name: "Learn more", button_url: "/services/laboratory", created_at: now, updated_at: now },
      { card_id: id(27), attachment_id: IMG.field.id, title: "Mineral exploration", description: "Assessing the country's mineral potential and sharing the results with investors and decision makers.", button_name: "Learn more", button_url: "/research/mineral-exploration", created_at: now, updated_at: now },
    ]);

    // ---------- services ----------
    const services = [
      ["Map", "Geological Mapping", "Regional and detailed geological, geophysical and geochemical mapping."],
      ["FlaskConical", "Laboratory & Analysis", "Rock, mineral, soil and water testing with certified results."],
      ["Pickaxe", "Mineral Exploration", "Assessment of mineral potential and exploration support."],
      ["Activity", "Geohazard Assessment", "Studies of seismic, volcanic and landslide hazards to reduce risk."],
      ["Droplets", "Hydrogeology", "Groundwater investigation and assessment for water supply planning."],
      ["Database", "Geoscience Data", "Access to geological maps, reports and archived geoscience data."],
    ];
    await queryInterface.bulkInsert("services", services.map(([icon, title, content], i) => ({
      service_id: id(30 + i), icon, title, content, created_at: now,
    })));

    // ---------- about: background ----------
    await queryInterface.bulkInsert("backgrounds", [{
      background_id: id(40),
      title: "Institute Background",
      description: "The national institution responsible for generating and sharing geoscience information about Ethiopia.",
      icon: "Globe2",
      content: "The Geological Institute of Ethiopia (GIE) carries out geological, geophysical, geochemical and hydrogeological investigations across the country. It produces geological maps, assesses mineral, geothermal and groundwater resources, studies geohazards, and manages the national geoscience data archive so that government, investors, researchers and communities can build on reliable knowledge of the ground.",
      created_at: now, updated_at: now,
    }]);
    await queryInterface.bulkInsert("background_attachments", [
      { background_attachment_id: id(41), background_id: id(40), attachment_id: IMG.geoMap.id, created_at: now },
    ]);

    // ---------- about: mission, vision, values ----------
    await queryInterface.bulkInsert("strategies", [{
      strategy_id: id(45),
      title: "Mission, Vision and Values",
      description: "The principles that guide how the Geological Institute of Ethiopia works.",
      created_at: now, updated_at: now,
    }]);
    await queryInterface.bulkInsert("strategy_sections", [
      { section_id: id(46), strategy_id: id(45), type: "mission", title: "Our Mission", attachment_id: IMG.canyon.id, content: "To generate, manage and share reliable geoscience information that supports the sustainable development of Ethiopia's natural resources and the safety of its people." },
      { section_id: id(47), strategy_id: id(45), type: "vision", title: "Our Vision", attachment_id: IMG.ethMap.id, content: "To be a leading centre of geoscience excellence in Africa." },
      { section_id: id(48), strategy_id: id(45), type: "core_values", title: "Our Values", attachment_id: IMG.minerals.id, content: "The values that shape our work." },
    ]);
    const values = [
      ["ShieldCheck", "Integrity", "We report what the ground tells us, accurately and impartially."],
      ["Microscope", "Scientific excellence", "We apply sound methods and keep our skills and equipment current."],
      ["Share2", "Openness", "We make geoscience data accessible to the public, investors and researchers."],
      ["Leaf", "Sustainability", "We support development that protects the environment and communities."],
    ];
    await queryInterface.bulkInsert("core_values", values.map(([icon, title, content], i) => ({
      value_id: id(50 + i), section_id: id(48), icon, title, content, sort_order: i + 1,
    })));

    // ---------- about: leadership (structure only; names are placeholders) ----------
    const HEADER = "Geological Institute of Ethiopia";
    await queryInterface.bulkInsert("leadership", [
      { leadership_id: id(60), parent_id: null, level: 1, header: HEADER, name: "Director General (name to be confirmed)", title: "Director General", description: "Placeholder. Replace with the Director General's name, photo and biography in the admin panel.", is_active: true, created_at: now, updated_at: now },
    ]);
    await queryInterface.bulkInsert("leadership", [
      { leadership_id: id(61), parent_id: id(60), level: 2, header: HEADER, name: "Deputy Director General, Geoscience (name to be confirmed)", title: "Deputy Director General", description: "Placeholder. Geoscience research and mapping.", is_active: true, created_at: now, updated_at: now },
      { leadership_id: id(62), parent_id: id(60), level: 2, header: HEADER, name: "Deputy Director General, Services (name to be confirmed)", title: "Deputy Director General", description: "Placeholder. Laboratory, data and support services.", is_active: true, created_at: now, updated_at: now },
    ]);

    // ---------- news ----------
    await queryInterface.bulkInsert("tags", [
      { tag_id: id(70), name: "Geological Mapping", created_at: now },
      { tag_id: id(71), name: "Geoscience Data", created_at: now },
      { tag_id: id(72), name: "Laboratory", created_at: now },
      { tag_id: id(73), name: "Geohazards", created_at: now },
    ]);
    const news = [
      {
        news_id: id(80), cover: IMG.field.id, tags: [id(70)], ago: 3,
        title: "Sample: GIE field teams begin a new season of regional geological mapping",
        content: P(
          "This is sample news content for the GIE portal. Field teams from the Geological Institute of Ethiopia have started a new season of regional geological mapping.",
          "The work combines field observation, sampling and remote sensing to update the national geological map and identify areas for more detailed study.",
        ),
      },
      {
        news_id: id(81), cover: IMG.minerals.id, tags: [id(72)], ago: 10,
        title: "Sample: Laboratory services open to exploration companies and researchers",
        content: P(
          "This is sample news content for the GIE portal. The Institute's laboratories provide rock, mineral, soil and water analysis.",
          "Companies and researchers can submit samples and receive certified results. Contact the Institute for submission requirements and turnaround times.",
        ),
      },
      {
        news_id: id(82), cover: IMG.volcanic.id, tags: [id(73), id(71)], ago: 21,
        title: "Sample: Geohazard monitoring along the Main Ethiopian Rift",
        content: P(
          "This is sample news content for the GIE portal. GIE geoscientists study volcanic, seismic and ground-deformation activity along the Rift Valley.",
          "Their findings inform land-use planning, infrastructure design and geothermal development in the region.",
        ),
      },
    ];
    await queryInterface.bulkInsert("news", news.map((n) => ({
      news_id: n.news_id, title: n.title, content: JSON.stringify(n.content), author: "GIE Communications",
      status: "published", published_at: days(-n.ago), read_time_minutes: 2, read_time_max_minutes: 3,
      created_at: days(-n.ago), updated_at: days(-n.ago),
    })));
    await queryInterface.bulkInsert("news_attachments", news.map((n, i) => ({
      news_attachment_id: id(85 + i), news_id: n.news_id, attachment_id: n.cover, category: "headline", is_cover: true, created_at: now,
    })));
    let tagRow = 90;
    await queryInterface.bulkInsert("news_tags", news.flatMap((n) => n.tags.map((t) => ({
      news_tag_id: id(tagRow++), news_id: n.news_id, tag_id: t, created_at: now,
    }))));

    // ---------- events ----------
    await queryInterface.bulkInsert("event_categories", [
      { event_category_id: id(100), name: "Workshop", created_at: now },
      { event_category_id: id(101), name: "Conference", created_at: now },
      { event_category_id: id(102), name: "Training", created_at: now },
    ]);
    const events = [
      { event_id: id(105), cat: id(101), cover: IMG.geoMap.id, start: 30, title: "Sample: National Geoscience Data Forum", description: "A sample event for the GIE portal: a forum on access to and use of national geoscience data.", location: "Addis Ababa" },
      { event_id: id(106), cat: id(102), cover: IMG.night.id, start: 45, title: "Sample: Field Geology Training for Young Geoscientists", description: "A sample event for the GIE portal: hands-on training in field mapping and sampling methods.", location: "Addis Ababa" },
    ];
    await queryInterface.bulkInsert("events", events.map((e) => ({
      event_id: e.event_id, event_category_id: e.cat, title: e.title, description: e.description, content: P(e.description),
      start_time: days(e.start), end_time: new Date(days(e.start).getTime() + 8 * 3600000), location: e.location,
      organizer: "Geological Institute of Ethiopia", status: "published", publish_start: now, published_at: now,
      approved_by: ADMIN_USER_ID, approved_at: now, created_by: ADMIN_USER_ID, created_at: now, updated_at: now,
    })));
    await queryInterface.bulkInsert("event_attachments", events.map((e, i) => ({
      event_attachment_id: id(110 + i), event_id: e.event_id, attachment_id: e.cover, is_cover: true, sort_order: 0, created_at: now,
    })));

    // ---------- tenders & vacancies ----------
    await queryInterface.bulkInsert("tenders", [{
      tender_id: id(120), title: "Sample: Supply of laboratory consumables", reference_number: "GIE-SAMPLE-001",
      description: "Sample tender for the GIE portal. Replace with a real tender notice.",
      published_date: date(-2), closing_date: date(28), status: "published", created_at: now, updated_at: now,
    }]);
    await queryInterface.bulkInsert("vacancies", [{
      vacancy_id: id(125), job_title: "Sample: Field Geologist", department: "Geological Mapping", location: "Addis Ababa",
      employment_type: "full_time", positions: 2,
      description: "Sample vacancy for the GIE portal. Replace with a real vacancy notice.",
      requirements: "BSc or MSc in Geology or a related field.",
      published_date: date(-2), application_deadline: date(21), status: "published", created_at: now, updated_at: now,
    }]);

    // ---------- footer, social, contact ----------
    await queryInterface.bulkInsert("footers", [{
      footer_id: id(130), title: "Geological Institute of Ethiopia", attachment_id: IMG.logo.id,
      text: `© ${now.getFullYear()} Geological Institute of Ethiopia. All rights reserved.`,
      content: "Generating and sharing reliable geoscience information for Ethiopia's sustainable development.",
      created_at: now, updated_at: now,
    }]);
    await queryInterface.bulkInsert("footer_sections", [
      { footer_section_id: id(131), footer_id: id(130), section_name: "Quick Links", links: JSON.stringify([
        { label: "About GIE", url: "/about" }, { label: "Services", url: "/services" }, { label: "News & Updates", url: "/news" },
      ]), created_at: now, updated_at: now },
      { footer_section_id: id(132), footer_id: id(130), section_name: "Products", links: JSON.stringify([
        { label: "Publications", url: "/products/publications" }, { label: "Geological Maps", url: "/products/geological-maps" }, { label: "Reports", url: "/products/reports" },
      ]), created_at: now, updated_at: now },
    ]);
    await queryInterface.bulkInsert("social_medias", [
      { social_media_id: id(135), platform_name: "Facebook", icon: "Facebook", url: "https://www.facebook.com/", created_at: now, updated_at: now },
      { social_media_id: id(136), platform_name: "Telegram", icon: "Send", url: "https://t.me/", created_at: now, updated_at: now },
      { social_media_id: id(137), platform_name: "LinkedIn", icon: "Linkedin", url: "https://www.linkedin.com/", created_at: now, updated_at: now },
    ]);
    await queryInterface.bulkInsert("federal_office_contacts", [{
      federal_office_id: id(140),
      office_address: "Geological Institute of Ethiopia, Addis Ababa, Ethiopia (placeholder address)",
      phone: "+251 000 000 000 (placeholder)",
      email: "info@example.com",
      map_location: "Addis Ababa, Ethiopia",
      created_at: now, updated_at: now,
    }]);
  },

  async down(queryInterface) {
    await removeSample(queryInterface);
  },
};
