"use strict";

const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const { Op, fn, col, literal } = require("sequelize");
const { Report, ReportType, Attachment, User } = require("../../models");
const { moveFileSync } = require("../../utils/fileMove");
const { storedUploadName } = require("../../utils/uploadName");
const { streamPdf } = require("../../utils/pdfStream");

/** PDFs are kept outside /uploads so they are only reachable through view/download below. */
const STORAGE_DIR = path.resolve(__dirname, "../../storage/reports");
fs.mkdirSync(STORAGE_DIR, { recursive: true });

const PDF_FILE = /^[0-9a-f-]{36}\.pdf$/;
const pdfPath = (file) => (file && PDF_FILE.test(file) ? path.join(STORAGE_DIR, file) : null);
const removePdf = (file) => {
  const p = pdfPath(file);
  if (p) fs.promises.unlink(p).catch(() => undefined);
};

const PAGE_SIZE = 10;
const EXCERPT = 320;

const slugify = (text) =>
  String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120) || "report";

async function uniqueSlug(base, exceptId) {
  let slug = base;
  for (let n = 2; ; n++) {
    const clash = await Report.findOne({
      where: { slug, ...(exceptId ? { report_id: { [Op.ne]: exceptId } } : {}) },
      attributes: ["report_id"],
    });
    if (!clash) return slug;
    slug = `${base}-${n}`;
  }
}

const TYPE_ATTRS = ["type_id", "slug", "name", "name_am", "description", "description_am", "color", "sort_order"];
const withType = { model: ReportType, as: "type", attributes: TYPE_ATTRS };
const LIST_ATTRS = [
  "report_id", "slug", "title", "title_am", "type_id", "area", "area_am", "region", "year", "report_number", "abstract", "abstract_am",
];
const DETAIL_ATTRS = [
  ...LIST_ATTRS, "authors", "pages", "contents", "access_mode", "cover_path", "published_at",
];

const excerpt = (text) => {
  if (!text) return null;
  const clean = String(text).replace(/\s+/g, " ").trim();
  if (clean.length <= EXCERPT) return clean;
  return `${clean.slice(0, clean.lastIndexOf(" ", EXCERPT) > 200 ? clean.lastIndexOf(" ", EXCERPT) : EXCERPT)}…`;
};

/** A list entry: the abstract is cut to an excerpt; no storage details. */
const toListItem = (r) => {
  const j = r.toJSON();
  const out = {};
  for (const k of LIST_ATTRS) out[k] = j[k];
  out.abstract = excerpt(j.abstract);
  out.abstract_am = excerpt(j.abstract_am);
  out.type = j.type || null;
  return out;
};

/** The full public record: no storage details, only whether a PDF exists and its size. */
const toDetail = (r) => {
  const j = r.toJSON();
  const out = {};
  for (const k of DETAIL_ATTRS) out[k] = j[k];
  out.type = j.type || null;
  out.has_pdf = !!j.pdf_file;
  out.pdf_size = j.pdf_file ? Number(j.pdf_size) || null : null;
  return out;
};

const NEWEST = [[literal('"Report"."year" DESC NULLS LAST')], ["published_at", "DESC NULLS LAST"], ["title", "ASC"]];
const OLDEST = [[literal('"Report"."year" ASC NULLS LAST')], ["published_at", "ASC NULLS LAST"], ["title", "ASC"]];
const escapeLike = (s) => s.replace(/[%_\\]/g, "\\$&");

/* ------------------------------------------------------------------ public */

/** GET /api/reports?type=slug&region=&search=&sort=newest|oldest&page=1 — published reports with a type. */
exports.listPublished = async (req, res) => {
  try {
    const where = { is_published: true };
    const search = String(req.query.search || "").trim().slice(0, 100);
    if (search) {
      const like = { [Op.iLike]: `%${escapeLike(search)}%` };
      where[Op.or] = [
        { title: like }, { title_am: like }, { area: like }, { area_am: like }, { region: like },
        { report_number: like }, { authors: like }, { abstract: like },
      ];
    }
    const region = String(req.query.region || "").trim().slice(0, 80);
    if (region) where.region = region;
    const type = String(req.query.type || "");
    // Reports without a type are hidden from the public page, as on the maps page.
    const include = [{ ...withType, required: true, ...(/^[a-z0-9-]{1,80}$/.test(type) ? { where: { slug: type } } : {}) }];
    const page = Math.max(1, Math.min(1000, parseInt(req.query.page, 10) || 1));
    const { rows, count } = await Report.findAndCountAll({
      where,
      include,
      attributes: LIST_ATTRS,
      order: req.query.sort === "oldest" ? OLDEST : NEWEST,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    });
    res.json({ success: true, data: rows.map(toListItem), total: count, page, pages: Math.max(1, Math.ceil(count / PAGE_SIZE)) });
  } catch (error) {
    console.error("List reports error:", error);
    res.status(500).json({ success: false, message: "Could not load the reports." });
  }
};

/** GET /api/reports/filters — report types and regions, each with its number of published reports. */
exports.listFilters = async (req, res) => {
  try {
    const types = await ReportType.findAll({ attributes: TYPE_ATTRS, order: [["sort_order", "ASC"], ["name", "ASC"]], raw: true });
    const published = { is_published: true, type_id: { [Op.ne]: null } };
    const counts = await Report.findAll({
      where: published,
      attributes: ["type_id", [fn("COUNT", col("report_id")), "n"]],
      group: ["type_id"],
      raw: true,
    });
    const regions = await Report.findAll({
      where: { ...published, region: { [Op.and]: [{ [Op.ne]: null }, { [Op.ne]: "" }] } },
      attributes: ["region", [fn("COUNT", col("report_id")), "n"]],
      group: ["region"],
      order: [["region", "ASC"]],
      raw: true,
    });
    const byId = Object.fromEntries(counts.map((c) => [c.type_id, Number(c.n)]));
    const typed = types.map((t) => ({ ...t, report_count: byId[t.type_id] || 0 }));
    res.json({
      success: true,
      data: typed,
      regions: regions.map((r) => ({ name: r.region, report_count: Number(r.n) })),
      total: typed.reduce((s, t) => s + t.report_count, 0),
    });
  } catch (error) {
    console.error("List report filters error:", error);
    res.status(500).json({ success: false, message: "Could not load the report types." });
  }
};

/** GET /api/reports/item/:slug — one published report, with up to three others of the same type. */
exports.getPublished = async (req, res) => {
  try {
    const r = await Report.findOne({
      where: { slug: req.params.slug, is_published: true, type_id: { [Op.ne]: null } },
      include: [withType],
    });
    if (!r) return res.status(404).json({ success: false, message: "Report not found." });
    const related = await Report.findAll({
      where: { is_published: true, type_id: r.type_id, report_id: { [Op.ne]: r.report_id } },
      include: [withType],
      attributes: LIST_ATTRS,
      order: NEWEST,
      limit: 3,
    });
    res.json({ success: true, data: toDetail(r), related: related.map(toListItem) });
  } catch (error) {
    console.error("Get report error:", error);
    res.status(500).json({ success: false, message: "Could not load the report." });
  }
};

/** GET /api/reports/item/:slug/view (published reports only) */
exports.viewPdf = async (req, res) => {
  try {
    const r = await Report.findOne({ where: { slug: req.params.slug, is_published: true } });
    if (!r || !r.pdf_file) return res.status(404).json({ success: false, message: "The PDF is not available." });
    if (!req.headers.range || req.headers.range.startsWith("bytes=0-")) {
      Report.increment("views_count", { where: { report_id: r.report_id } }).catch(() => undefined);
    }
    streamPdf(req, res, pdfPath(r.pdf_file), `${r.slug}.pdf`, false);
  } catch (error) {
    console.error("View report error:", error);
    res.status(500).json({ success: false, message: "Could not open the PDF." });
  }
};

/** GET /api/reports/item/:slug/download (open-access reports only) */
exports.downloadPdf = async (req, res) => {
  try {
    const r = await Report.findOne({ where: { slug: req.params.slug, is_published: true } });
    if (!r || !r.pdf_file) return res.status(404).json({ success: false, message: "The PDF is not available." });
    if (r.access_mode !== "open_access") {
      return res.status(403).json({ success: false, message: "This report can be read online but not downloaded." });
    }
    Report.increment("downloads_count", { where: { report_id: r.report_id } }).catch(() => undefined);
    streamPdf(req, res, pdfPath(r.pdf_file), `${r.slug}.pdf`, true);
  } catch (error) {
    console.error("Download report error:", error);
    res.status(500).json({ success: false, message: "Could not download the PDF." });
  }
};

/* ------------------------------------------------------------------ admin */

/** GET /api/reports/admin/all — every report, drafts included (no abstracts, to keep it light). */
exports.adminList = async (req, res) => {
  try {
    const rows = await Report.findAll({
      attributes: { exclude: ["abstract", "abstract_am", "contents"] },
      include: [withType, { model: User, as: "editor", attributes: ["full_name"] }],
      order: [["updated_at", "DESC"]],
    });
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Admin list reports error:", error);
    res.status(500).json({ success: false, message: "Could not load the reports." });
  }
};

/** GET /api/reports/admin/:id */
exports.adminGet = async (req, res) => {
  try {
    const r = await Report.findByPk(req.params.id, { include: [withType] });
    if (!r) return res.status(404).json({ success: false, message: "Report not found." });
    res.json({ success: true, data: r });
  } catch (error) {
    console.error("Admin get report error:", error);
    res.status(500).json({ success: false, message: "Could not load the report." });
  }
};

/** Cover path from the attachment the client chose (never a client-supplied path). */
async function coverFields(attachmentId) {
  if (!attachmentId) return { cover_attachment_id: null, cover_path: null };
  const a = await Attachment.findByPk(attachmentId);
  if (!a) throw Object.assign(new Error("The cover image was not found. Upload it again."), { status: 400 });
  return { cover_attachment_id: a.attachment_id, cover_path: a.file_path_medium || a.file_path_large || a.file_path };
}

async function bodyToFields(body, existing) {
  const nullIfBlank = (v) => (v === "" || v === undefined ? null : v);
  if (body.type_id) {
    const type = await ReportType.findByPk(body.type_id);
    if (!type) throw Object.assign(new Error("That report type no longer exists."), { status: 400 });
  }
  if (body.pdf_file && !fs.existsSync(pdfPath(body.pdf_file))) {
    throw Object.assign(new Error("The PDF was not found. Upload it again."), { status: 400 });
  }
  const slug = await uniqueSlug(body.slug || slugify(body.title), existing?.report_id);
  const publishing = body.is_published && !existing?.is_published;
  return {
    slug,
    title: body.title,
    title_am: nullIfBlank(body.title_am),
    type_id: nullIfBlank(body.type_id),
    area: nullIfBlank(body.area),
    area_am: nullIfBlank(body.area_am),
    region: nullIfBlank(body.region),
    year: body.year ?? null,
    report_number: nullIfBlank(body.report_number),
    authors: nullIfBlank(body.authors),
    pages: body.pages ?? null,
    abstract: nullIfBlank(body.abstract),
    abstract_am: nullIfBlank(body.abstract_am),
    contents: nullIfBlank(body.contents),
    access_mode: body.access_mode,
    ...(await coverFields(nullIfBlank(body.cover_attachment_id))),
    pdf_file: nullIfBlank(body.pdf_file),
    pdf_name: body.pdf_file ? nullIfBlank(body.pdf_name) : null,
    pdf_size: body.pdf_file ? body.pdf_size ?? null : null,
    is_published: body.is_published,
    published_at: publishing ? new Date() : existing?.published_at ?? null,
  };
}

const fail = (res, error, fallback) => {
  if (error.status === 400) return res.status(400).json({ success: false, message: error.message });
  console.error(fallback, error);
  res.status(500).json({ success: false, message: fallback });
};

/** POST /api/reports */
exports.create = async (req, res) => {
  try {
    const fields = await bodyToFields(req.body, null);
    const r = await Report.create({ report_id: uuidv4(), ...fields, updated_by: req.user.user_id });
    res.status(201).json({ success: true, data: r });
  } catch (error) {
    fail(res, error, "Could not save the report.");
  }
};

/** PUT /api/reports/:id */
exports.update = async (req, res) => {
  try {
    const r = await Report.findByPk(req.params.id);
    if (!r) return res.status(404).json({ success: false, message: "Report not found." });
    const oldPdf = r.pdf_file;
    const fields = await bodyToFields(req.body, r);
    await r.update({ ...fields, updated_by: req.user.user_id });
    if (oldPdf && oldPdf !== r.pdf_file) removePdf(oldPdf);
    res.json({ success: true, data: r });
  } catch (error) {
    fail(res, error, "Could not save the report.");
  }
};

/** DELETE /api/reports/:id — also removes its PDF. */
exports.remove = async (req, res) => {
  try {
    const r = await Report.findByPk(req.params.id);
    if (!r) return res.status(404).json({ success: false, message: "Report not found." });
    const file = r.pdf_file;
    await r.destroy();
    removePdf(file);
    res.json({ success: true, message: "Report deleted." });
  } catch (error) {
    fail(res, error, "Could not delete the report.");
  }
};

/** POST /api/reports/upload-pdf (field "file"): PDF only, checked by its first bytes. */
exports.uploadPdf = async (req, res) => {
  const tmp = req.file?.path;
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "Choose a PDF file." });
    const fd = await fs.promises.open(tmp, "r");
    const head = Buffer.alloc(5);
    await fd.read(head, 0, 5, 0);
    await fd.close();
    if (head.toString("latin1") !== "%PDF-") {
      await fs.promises.unlink(tmp).catch(() => undefined);
      return res.status(400).json({ success: false, message: "That file is not a PDF." });
    }
    const file = `${uuidv4()}.pdf`;
    moveFileSync(tmp, path.join(STORAGE_DIR, file));
    res.status(201).json({ success: true, file: { pdf_file: file, pdf_name: storedUploadName(req.file.originalname), pdf_size: req.file.size } });
  } catch (error) {
    if (tmp) fs.promises.unlink(tmp).catch(() => undefined);
    fail(res, error, "Could not upload the PDF.");
  }
};

/** DELETE /api/reports/upload-pdf/:file — removes a PDF uploaded in this visit but not saved. */
exports.discardPdf = async (req, res) => {
  const file = req.params.file;
  if (!PDF_FILE.test(file)) return res.status(400).json({ success: false, message: "Invalid file." });
  const used = await Report.findOne({ where: { pdf_file: file }, attributes: ["report_id"] });
  if (!used) removePdf(file);
  res.json({ success: true });
};

/* ------------------------------------------------------------------ types */

const typeFields = (b) => ({
  name: b.name,
  name_am: b.name_am || null,
  description: b.description || null,
  description_am: b.description_am || null,
  color: b.color,
  sort_order: b.sort_order ?? 0,
});

exports.createType = async (req, res) => {
  try {
    const base = slugify(req.body.name);
    let slug = base;
    for (let n = 2; await ReportType.findOne({ where: { slug } }); n++) slug = `${base}-${n}`;
    const t = await ReportType.create({ type_id: uuidv4(), slug, ...typeFields(req.body) });
    res.status(201).json({ success: true, data: t });
  } catch (error) {
    fail(res, error, "Could not add the report type.");
  }
};

exports.updateType = async (req, res) => {
  try {
    const t = await ReportType.findByPk(req.params.id);
    if (!t) return res.status(404).json({ success: false, message: "Report type not found." });
    await t.update(typeFields(req.body));
    res.json({ success: true, data: t });
  } catch (error) {
    fail(res, error, "Could not save the report type.");
  }
};

/** Reports of a deleted type stay, without a type (and off the public page until given one). */
exports.deleteType = async (req, res) => {
  try {
    const t = await ReportType.findByPk(req.params.id);
    if (!t) return res.status(404).json({ success: false, message: "Report type not found." });
    await t.destroy();
    res.json({ success: true, message: "Report type deleted." });
  } catch (error) {
    fail(res, error, "Could not delete the report type.");
  }
};
