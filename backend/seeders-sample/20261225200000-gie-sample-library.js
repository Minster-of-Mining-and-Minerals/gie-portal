"use strict";

/**
 * Sample publications and reports — for local development and demos only.
 *
 * Fills /products/publications and /products/reports with sample entries so the pages can be seen
 * working: titles across every category and report type, Ethiopian regions, abstracts, contents,
 * and small sample PDFs (read online, download, and read-only cases; some entries have no PDF).
 *
 * The entries are invented. Reference and report numbers start with "SAMPLE-", no authors are
 * named, the abstracts describe what such a study covers without stating results, and every PDF
 * says "Sample document". Remove them before going live.
 *
 * Run only this file (the folder's other sample file would replace edited home page content):
 *   npm run seed:sample:library        load (re-running replaces these rows and PDFs)
 *   npm run seed:sample:library:undo   remove exactly these rows and PDFs
 */

const fs = require("fs");
const path = require("path");

const ADMIN_USER_ID = "00000000-0000-4000-8000-000000000001";
const PUB_DIR = path.join(__dirname, "../storage/publications");
const REP_DIR = path.join(__dirname, "../storage/reports");

// Fixed ids so the seeder can be re-run and undone precisely.
const pubId = (n) => `b2e00000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const repId = (n) => `c3e00000-0000-4000-8000-${String(n).padStart(12, "0")}`;

/* ------------------------------------------------------------------ sample PDF */

/** A small valid PDF: a title page and text pages, each marked as a sample document. */
function samplePdf(title, kind, pages = 3) {
  const esc = (s) => s.replace(/[\\()]/g, "\\$&").replace(/[^\x20-\x7e]/g, "-");
  const wrap = (s, n) => {
    const out = [];
    let line = "";
    for (const w of s.split(" ")) {
      if ((line + " " + w).trim().length > n) { out.push(line.trim()); line = w; } else line += " " + w;
    }
    if (line.trim()) out.push(line.trim());
    return out;
  };
  const body = "This is a sample document created to test the website. It is not a publication or report of the Geological Institute of Ethiopia. ";
  const streams = [];
  const titleLines = wrap(title, 34).map((l, i) => `BT /F2 22 Tf 72 ${640 - i * 28} Td (${esc(l)}) Tj ET`).join("\n");
  streams.push(
    `BT /F1 11 Tf 72 770 Td (GEOLOGICAL INSTITUTE OF ETHIOPIA) Tj ET\n${titleLines}\n` +
      `BT /F1 12 Tf 72 520 Td (${esc(kind)}) Tj ET\nBT /F2 14 Tf 72 120 Td (Sample document - not a real ${esc(kind.toLowerCase())}) Tj ET`,
  );
  for (let p = 2; p <= pages; p++) {
    const lines = wrap(body.repeat(6), 80).map((l, i) => `BT /F1 11 Tf 72 ${700 - i * 18} Td (${esc(l)}) Tj ET`).join("\n");
    streams.push(`BT /F2 16 Tf 72 750 Td (${p - 1}. Sample section) Tj ET\n${lines}\nBT /F1 9 Tf 290 40 Td (${p}) Tj ET`);
  }
  // Objects: 1 catalog, 2 pages, 3 F1, 4 F2, then a page and its content for each page.
  const objs = [];
  const kids = streams.map((_, i) => `${5 + i * 2} 0 R`).join(" ");
  objs.push("<</Type/Catalog/Pages 2 0 R>>");
  objs.push(`<</Type/Pages/Kids[${kids}]/Count ${streams.length}>>`);
  objs.push("<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>");
  objs.push("<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold>>");
  streams.forEach((s, i) => {
    objs.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents ${6 + i * 2} 0 R/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>>>`);
    objs.push(`<</Length ${Buffer.byteLength(s, "latin1")}>>\nstream\n${s}\nendstream`);
  });
  let out = "%PDF-1.4\n";
  const offsets = [];
  objs.forEach((o, i) => {
    offsets.push(Buffer.byteLength(out, "latin1"));
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out, "latin1");
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

/* ------------------------------------------------------------------ publications */

// [category slug, title, year, pages, language, access ("open" | "online" | null = no PDF), summary]
const PUBLICATIONS = [
  ["bulletins", "Bulletin on the geology of the Afar depression", 2021, 64, "en", "open",
    "A bulletin on the rift structure, volcanic centres and sedimentary basins of the Afar depression, with a summary of past mapping in the region."],
  ["bulletins", "Bulletin on industrial minerals of central Ethiopia", 2019, 48, "en", "online",
    "An overview of industrial mineral occurrences in central Ethiopia, how they are explored, and their uses in construction and manufacturing."],
  ["bulletins", "Bulletin on groundwater in the Main Ethiopian Rift", 2016, 52, "en/am", null,
    "A review of aquifer types, recharge and water quality in the Main Ethiopian Rift, written for planners and water bureaus."],
  ["memoirs", "Memoir on the Precambrian basement of western Ethiopia", 2018, 210, "en", "open",
    "A memoir describing the rock units, structure and metamorphic history of the Precambrian basement in western Ethiopia."],
  ["memoirs", "Memoir on the Mesozoic sedimentary succession of the Blue Nile basin", 2014, 184, "en", "online",
    "A memoir on the sandstones, limestones and shales of the Blue Nile basin and how they record changes in the region's past environment."],
  ["explanatory-notes", "Explanatory note to the geological map of the Adigrat sheet", 2020, 72, "en", "open",
    "The explanatory note that accompanies the 1:250,000 geological map sheet: rock units, structure, economic geology and the mapping methods used."],
  ["explanatory-notes", "Explanatory note to the geological map of the Nekemte sheet", 2017, 68, "en", "open",
    "The explanatory note for the 1:250,000 Nekemte sheet, describing the map units, faults and known mineral occurrences."],
  ["explanatory-notes", "Explanatory note to the hydrogeological map of the Awash basin", 2015, 56, "en/am", null,
    "The note that explains the hydrogeological map of the Awash basin: aquifer classes, springs, boreholes and groundwater quality."],
  ["scientific-papers", "Seismicity and active faulting in the northern Main Ethiopian Rift", 2022, 18, "en", "open",
    "A paper on the distribution of earthquakes and active faults in the northern Main Ethiopian Rift and what they mean for hazard planning."],
  ["scientific-papers", "Stream sediment geochemistry as a guide to gold exploration", 2020, 22, "en", "online",
    "A paper on how stream sediment sampling and analysis are used to choose areas for detailed gold exploration."],
  ["scientific-papers", "Geothermal surface manifestations in the Ethiopian rift", 2018, 16, "en", "open",
    "A paper describing hot springs, fumaroles and altered ground in the Ethiopian rift and how they are mapped."],
];

/* ------------------------------------------------------------------ reports */

const CONTENTS = "1. Introduction\n2. Geological setting\n3. Methods\n4. Results\n5. Discussion\n6. Conclusions and recommendations\nReferences";

// [type slug, title, area, region, year, pages, access ("open" | "online" | null = no PDF), abstract, with contents]
const REPORTS = [
  ["exploration-reports", "Gold exploration in the Adola area", "Adola", "Oromia", 2021, 146, "open",
    "This report presents the results of gold exploration in the Adola area. Work included geological mapping, stream sediment and soil sampling, trenching and pitting, and laboratory analysis.\n\nThe report describes the host rocks and structures, the sampling results, and the targets recommended for detailed follow-up.", true],
  ["exploration-reports", "Tantalum and lithium exploration in the Kenticha area", "Kenticha", "Oromia", 2019, 128, "online",
    "This report covers exploration of pegmatites in the Kenticha area for tantalum and lithium. It describes the mapping of pegmatite bodies, the sampling programme and the analytical work, and recommends areas for further study.", true],
  ["exploration-reports", "Potash exploration in the Dallol area", "Dallol", "Afar", 2017, 112, "open",
    "This report presents exploration for potash salts in the Dallol depression: surface mapping, shallow drilling, brine and salt sampling, and laboratory analysis, with recommendations for further drilling.", false],
  ["exploration-reports", "Base metal exploration in the Tigray greenstone belt", "Western Tigray", "Tigray", 2015, 98, null,
    "This report describes reconnaissance exploration for base metals in volcanic and sedimentary rocks of the Tigray greenstone belt, including geological mapping, geochemical sampling and ground geophysical surveys.", false],
  ["resource-assessments", "Geothermal resource assessment of the Aluto area", "Aluto", "Oromia", 2022, 164, "open",
    "This report assesses the geothermal resource of the Aluto volcanic complex. It brings together geological, geochemical and geophysical surveys to describe the heat source, the reservoir and the fluid pathways.\n\nThe report sets out a conceptual model of the geothermal system and recommends sites for further investigation.", true],
  ["resource-assessments", "Groundwater potential assessment of the Raya valley", "Raya valley", "Tigray", 2020, 118, "online",
    "This report assesses the groundwater potential of the Raya valley. It describes the aquifers, recharge, borehole data and water quality, and identifies the areas best suited to further groundwater development.", true],
  ["resource-assessments", "Construction materials assessment around Addis Ababa", "Addis Ababa surroundings", "Oromia", 2018, 86, "open",
    "This report assesses sources of aggregate, sand and dimension stone around Addis Ababa: the rock types present, sampling and laboratory testing, and the suitability of each source for construction.", false],
  ["resource-assessments", "Geothermal resource assessment of the Tendaho area", "Tendaho", "Afar", 2016, 152, null,
    "This report assesses the geothermal resource of the Tendaho graben using geological mapping, fluid geochemistry and geophysical surveys, and proposes a conceptual model of the system.", true],
  ["technical-reports", "Landslide hazard assessment of the Dessie area", "Dessie", "Amhara", 2021, 94, "open",
    "This report assesses landslide hazard in and around Dessie. It describes the mapping of past landslides, slope and soil conditions, and the factors that trigger slope failure, and presents a hazard zonation map with recommendations for land use.", true],
  ["technical-reports", "Engineering geological investigation of a dam site on the Gibe river", "Gibe river", "Oromia", 2019, 136, "online",
    "This report presents an engineering geological investigation of a proposed dam site: geological mapping, core drilling, permeability testing and rock mass classification, with recommendations for the foundation design.", true],
  ["technical-reports", "Ground subsidence investigation in the Main Ethiopian Rift", "Adama and Metehara", "Oromia", 2017, 74, "open",
    "This report describes an investigation of ground cracks and subsidence in the Main Ethiopian Rift, including field mapping, trenching and geophysical profiles, and gives advice for roads and settlements.", false],
  ["technical-reports", "Seismic hazard assessment for the Hawassa area", "Hawassa", "Sidama", 2014, 82, null,
    "This report assesses seismic hazard in the Hawassa area from the record of past earthquakes and the mapping of active faults, and recommends measures for building design.", false],
  ["annual-reports", "Annual report 2023", "Whole country", null, 2023, 60, "open",
    "This report summarizes the Institute's activities during the year: geological mapping, mineral exploration, geoscience data services, laboratory and drilling work, and training.", false],
  ["annual-reports", "Annual report 2022", "Whole country", null, 2022, 58, "open",
    "This report summarizes the Institute's activities during the year across mapping, exploration, research and services.", false],
];

/* ------------------------------------------------------------------ seed / remove */

async function removeSample(queryInterface) {
  const pubIds = PUBLICATIONS.map((_, i) => pubId(i + 1));
  const repIds = REPORTS.map((_, i) => repId(i + 1));
  await queryInterface.bulkDelete("publications", { publication_id: pubIds });
  await queryInterface.bulkDelete("reports", { report_id: repIds });
  for (const i of pubIds) fs.rmSync(path.join(PUB_DIR, `${i}.pdf`), { force: true });
  for (const i of repIds) fs.rmSync(path.join(REP_DIR, `${i}.pdf`), { force: true });
}

module.exports = {
  async up(queryInterface) {
    await removeSample(queryInterface);
    fs.mkdirSync(PUB_DIR, { recursive: true });
    fs.mkdirSync(REP_DIR, { recursive: true });
    const now = new Date();

    const [cats] = await queryInterface.sequelize.query("SELECT category_id, slug FROM publication_categories");
    const catId = Object.fromEntries(cats.map((c) => [c.slug, c.category_id]));
    const [types] = await queryInterface.sequelize.query("SELECT type_id, slug FROM report_types");
    const typeId = Object.fromEntries(types.map((t) => [t.slug, t.type_id]));

    const pubs = PUBLICATIONS.map(([cat, title, year, pages, language, access, summary], i) => {
      const pid = pubId(i + 1);
      let pdf = { pdf_file: null, pdf_name: null, pdf_size: null };
      if (access) {
        const buf = samplePdf(title, "Publication", 4);
        fs.writeFileSync(path.join(PUB_DIR, `${pid}.pdf`), buf);
        pdf = { pdf_file: `${pid}.pdf`, pdf_name: "sample.pdf", pdf_size: buf.length };
      }
      return {
        publication_id: pid,
        slug: `sample-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`.slice(0, 150),
        title, title_am: null, summary, summary_am: null,
        category_id: catId[cat] ?? null, year, page_count: pages, language, authors: null,
        reference_number: `SAMPLE-P${String(i + 1).padStart(2, "0")}`,
        access_mode: access === "online" ? "online_only" : "open_access",
        cover_attachment_id: null, cover_path: null, ...pdf,
        is_published: true, published_at: now, views_count: 0, downloads_count: 0, updated_by: ADMIN_USER_ID,
        created_at: now, updated_at: now,
      };
    });
    await queryInterface.bulkInsert("publications", pubs);

    const reps = REPORTS.map(([type, title, area, region, year, pages, access, abstract, withContents], i) => {
      const rid = repId(i + 1);
      let pdf = { pdf_file: null, pdf_name: null, pdf_size: null };
      if (access) {
        const buf = samplePdf(title, "Report", 5);
        fs.writeFileSync(path.join(REP_DIR, `${rid}.pdf`), buf);
        pdf = { pdf_file: `${rid}.pdf`, pdf_name: "sample.pdf", pdf_size: buf.length };
      }
      return {
        report_id: rid,
        slug: `sample-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`.slice(0, 150),
        title, title_am: null, type_id: typeId[type] ?? null, area, area_am: null, region, year,
        report_number: `SAMPLE-R${String(i + 1).padStart(2, "0")}`, authors: null, pages,
        abstract, abstract_am: null, contents: withContents ? CONTENTS : null,
        access_mode: access === "online" ? "online_only" : "open_access",
        cover_attachment_id: null, cover_path: null, ...pdf,
        is_published: true, published_at: now, views_count: 0, downloads_count: 0, updated_by: ADMIN_USER_ID,
        created_at: now, updated_at: now,
      };
    });
    await queryInterface.bulkInsert("reports", reps);
  },

  async down(queryInterface) {
    await removeSample(queryInterface);
  },
};
