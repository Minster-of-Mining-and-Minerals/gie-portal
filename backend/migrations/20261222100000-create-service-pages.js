"use strict";

/**
 * Admin-managed content for the Services section pages (/services/<slug>).
 *
 * One row per page. Title and summary are bilingual; `content` holds the page body
 * (intro, "What we offer" items and the optional blocks: stats, chips, gallery, cards,
 * table, checklist, contact, side list). Its shape matches SectionPageContent in
 * frontend/src/lib/gie-sections.ts, which stays as the fallback when the API is unreachable.
 *
 * Seeds Drilling and Laboratory with their current content (sources: GIE Drilling Engineering
 * Service brochure; Overview GIE and Presentation-Directorate PDFs), and adds the
 * service_pages:read / service_pages:update permissions for the Super Admin role.
 */

const { v4: uuidv4 } = require("uuid");

const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";
const RESOURCE = "service_pages";
const ACTIONS = ["read", "update"];

const PAGES = [
  {
    slug: "drilling",
    sort_order: 1,
    title: { en: "Drilling", am: "ቁፋሮ" },
    summary: {
      en: "Exploration, groundwater and geotechnical drilling with modern rigs and experienced crews.",
      am: "በዘመናዊ መሣሪያዎችና ልምድ ባላቸው ባለሙያዎች የሚከናወን የፍለጋ፣ የከርሰ ምድር ውሃና የጂኦቴክኒክ ቁፋሮ።",
    },
    content: {
      intro: [
        "The Drilling Engineering Service delivers mineral exploration drilling and geotechnical testing across Ethiopia. Backed by senior professionals and technicians, the team has drilled for water, mineral exploration and geothermal projects since the Institute was established.",
        "Work has covered coring for mineral exploration and geotechnical studies for dams, foundations and irrigation, for government, non-governmental organizations and private companies.",
      ],
      highlightsTitle: "What we offer",
      highlights: [
        { title: "Core drilling", text: "High-recovery subsurface sampling for mineral exploration and geotechnical investigation." },
        { title: "Geotechnical testing", text: "Core orientation, standard penetration tests (SPT) and piezometer installation." },
        { title: "Permeability analysis", text: "Packer tests that evaluate the hydraulic conductivity of rock." },
        { title: "Soil investigation and technical assistance", text: "Soil investigation on site and technical support for your study." },
      ],
      details: {
        stats: [
          { value: "95,000+ m", label: "drilled for exploration projects" },
          { value: "200+", label: "boreholes for gold exploration" },
          { value: "25,000+ m", label: "cumulative depth of the gold boreholes" },
          { value: "PQ to NQ", label: "core sizes, single to triple tube" },
        ],
        gallery: [
          { src: "/services/drilling/rig-hillside.jpg", alt: "GIE drilling rig at a hillside exploration site" },
          { src: "/services/drilling/crew.jpg", alt: "Drilling crew working on a rig" },
          { src: "/services/drilling/core-boxes.jpg", alt: "Drill core laid out in wooden core boxes" },
          { src: "/services/drilling/truck-rig.jpg", alt: "GIE truck-mounted drilling rig" },
          { src: "/services/drilling/rig-site.jpg", alt: "Drillers handling rods at a rig" },
          { src: "/services/drilling/core-logging.jpg", alt: "Geologists logging core in the field" },
        ],
        table: {
          title: "Major drilling activities",
          intro: "For gold exploration alone, more than 200 boreholes with a cumulative depth of at least 25,000 metres. Selected projects:",
          columns: ["Project", "Work", "Owner or funder"],
          rows: [
            ["Legadanbi Gold project", "Gold exploration", "—"],
            ["Dul Gold Exploration", "Gold exploration", "Gold Star company"],
            ["Tulu-Kapi", "Gold exploration", "Gold Prospect Mining Company"],
            ["Dugi-Manbuk", "Exploration", "Ethio-Norway and UNDP projects"],
          ],
        },
        checklist: {
          title: "Requesting the service",
          intro: "Your letter of requisition should include:",
          items: [
            "Location of the drill site and its distance from Addis Ababa",
            "Accessibility of the site",
            "Distance from the water source to the boreholes",
            "Number of boreholes",
            "Total depth",
            "Maximum depth",
            "Distance between boreholes or between sites",
          ],
        },
        contact: {
          title: "Contact",
          items: [
            { label: "Tel.", value: "0913 033 156", href: "tel:+251913033156", icon: "phone" },
            { label: "P.O. Box", value: "2302", icon: "mail" },
            { label: "Office", value: "Geological Institute of Ethiopia, Addis Ababa", icon: "pin" },
          ],
        },
      },
    },
  },
  {
    slug: "laboratory",
    sort_order: 2,
    title: { en: "Laboratory", am: "ላቦራቶሪ" },
    summary: {
      en: "Rock, mineral, soil and water analysis with reliable, documented results.",
      am: "አስተማማኝና በሰነድ የተደገፈ ውጤት ያለው የአለት፣ የማዕድን፣ የአፈርና የውሃ ትንተና።",
    },
    content: {
      intro: [
        "The Geoscience Laboratory analyses samples collected by the Institute's own field programmes and by outside customers.",
        "It works through three desks: a geochemical laboratory, a physical and mineralogical laboratory, and a scientific equipment maintenance unit that keeps the instruments reliable.",
      ],
      highlightsTitle: "What we offer",
      highlights: [
        { title: "Geochemical analysis", text: "Major and trace elements in rock, soil, sediment and water, with AAS and XRF." },
        { title: "Mineralogy and petrography", text: "XRD mineral identification, thin sections and ore microscopy." },
        { title: "Geotechnical testing", text: "Compressive and shear strength, cone penetration and consolidation tests." },
        { title: "Coal testing", text: "Calorific value with a bomb calorimeter." },
      ],
      details: {
        chips: { title: "Samples we analyse", items: ["Sediment", "Soil", "Rock", "Water", "Coal"] },
        cards: {
          title: "Laboratory desks",
          items: [
            { title: "Geochemical Laboratory", text: "Chemical analysis of rock, soil, sediment, water and coal.", icon: "flask" },
            { title: "Physical & Mineralogical Laboratory", text: "Mineral identification, petrography and the physical properties of rock and soil.", icon: "gem" },
            { title: "Scientific Equipment Maintenance", text: "Keeps laboratory and field instruments calibrated and in working order.", icon: "wrench" },
          ],
        },
        table: {
          title: "Equipment",
          columns: ["Instrument", "Desk", "Used for"],
          rows: [
            ["Atomic Absorption Spectrometer (AAS)", "Geochemical", "Major and trace element analysis"],
            ["X-ray Fluorescence (XRF)", "Geochemical", "Elemental composition of rocks and soils"],
            ["Bomb calorimeter", "Geochemical", "Calorific value of coal"],
            ["X-ray Diffraction (XRD)", "Physical & Mineralogical", "Mineral and clay identification"],
            ["Optical and ore microscopes", "Physical & Mineralogical", "Petrography and ore mineralogy"],
            ["Thin-section machines", "Physical & Mineralogical", "Preparing rock thin sections"],
            ["Compressive and shear strength testers", "Physical & Mineralogical", "Strength of rock and soil"],
            ["Cone penetrometer", "Physical & Mineralogical", "Soil penetration resistance"],
            ["Consolidation test machines", "Physical & Mineralogical", "Soil settlement under load"],
          ],
        },
        sideList: {
          title: "Who uses the laboratory",
          image: { src: "/services/laboratory/mineral-samples.jpg", alt: "Mineral specimens" },
          items: [
            "GIE mapping, exploration and geothermal teams",
            "Mining and exploration companies",
            "Consultants and contractors",
            "Universities and researchers",
            "Government bodies and projects",
          ],
        },
      },
    },
  },
];

module.exports = {
  async up(queryInterface, Sequelize) {
    const t = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.createTable(
        "service_pages",
        {
          service_page_id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
          section: { type: Sequelize.STRING(30), allowNull: false, defaultValue: "services" },
          slug: { type: Sequelize.STRING(80), allowNull: false },
          title: { type: Sequelize.JSONB, allowNull: false },
          summary: { type: Sequelize.JSONB, allowNull: false },
          content: { type: Sequelize.JSONB, allowNull: false, defaultValue: {} },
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
      await queryInterface.addIndex("service_pages", ["section", "slug"], {
        unique: true,
        name: "service_pages_section_slug_unique",
        transaction: t,
      });

      const now = new Date();
      await queryInterface.bulkInsert(
        "service_pages",
        PAGES.map((p) => ({
          service_page_id: uuidv4(),
          section: "services",
          slug: p.slug,
          title: JSON.stringify(p.title),
          summary: JSON.stringify(p.summary),
          content: JSON.stringify(p.content),
          sort_order: p.sort_order,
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
      await queryInterface.dropTable("service_pages", { transaction: t });
      await t.commit();
    } catch (err) {
      await t.rollback();
      throw err;
    }
  },
};
