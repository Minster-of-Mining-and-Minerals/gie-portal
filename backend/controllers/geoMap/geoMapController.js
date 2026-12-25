"use strict";

const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const { Op, fn, col } = require("sequelize");
const { GeoMap, MapType, Attachment, User } = require("../../models");
const { moveFileSync } = require("../../utils/fileMove");
const { storedUploadName } = require("../../utils/uploadName");
const { streamPdf: streamFile } = require("../../utils/pdfStream");

/** PDFs are kept outside /uploads so they are only reachable through view/download below. */
const STORAGE_DIR = path.resolve(__dirname, "../../storage/maps");
fs.mkdirSync(STORAGE_DIR, { recursive: true });

const PDF_FILE = /^[0-9a-f-]{36}\.pdf$/;
const pdfPath = (file) => (file && PDF_FILE.test(file) ? path.join(STORAGE_DIR, file) : null);
const removePdf = (file) => {
  const p = pdfPath(file);
  if (p) fs.promises.unlink(p).catch(() => undefined);
};

const slugify = (text) =>
  String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120) || "map";

async function uniqueSlug(base, exceptId) {
  let slug = base;
  for (let n = 2; ; n++) {
    const clash = await GeoMap.findOne({
      where: { slug, ...(exceptId ? { map_id: { [Op.ne]: exceptId } } : {}) },
      attributes: ["map_id"],
    });
    if (!clash) return slug;
    slug = `${base}-${n}`;
  }
}

const PUBLIC_ATTRS = [
  "map_id", "slug", "title", "title_am", "type_id", "scale", "coverage", "coverage_am", "edition",
  "access_mode", "thumb_path", "sort_order", "published_at",
];
const TYPE_ATTRS = ["type_id", "slug", "name", "name_am", "description", "description_am", "style", "sort_order"];
const withType = { model: MapType, as: "type", attributes: TYPE_ATTRS };

/** Public JSON for one map: no storage details, just whether a PDF exists. */
const toPublic = (m) => {
  const j = m.toJSON();
  const out = {};
  for (const k of PUBLIC_ATTRS) out[k] = j[k];
  out.type = j.type || null;
  out.has_pdf = !!j.pdf_file;
  return out;
};

const ORDER = [[{ model: MapType, as: "type" }, "sort_order", "ASC NULLS LAST"], ["sort_order", "ASC"], ["title", "ASC"]];

/* ------------------------------------------------------------------ public */

/** GET /api/maps?type=slug&search= — published maps (the sheet index is listed separately). */
exports.listPublished = async (req, res) => {
  try {
    const where = { is_published: true, is_sheet_index: false };
    const search = String(req.query.search || "").trim().slice(0, 100);
    if (search) {
      const like = { [Op.iLike]: `%${search.replace(/[%_\\]/g, "\\$&")}%` };
      where[Op.or] = [{ title: like }, { title_am: like }, { scale: like }, { coverage: like }, { coverage_am: like }];
    }
    const type = String(req.query.type || "");
    const include = [{ ...withType, ...(/^[a-z0-9-]{1,80}$/.test(type) ? { where: { slug: type }, required: true } : {}) }];
    const rows = await GeoMap.findAll({ where, include, order: ORDER, limit: 200 });
    res.json({ success: true, data: rows.map(toPublic) });
  } catch (error) {
    console.error("List maps error:", error);
    res.status(500).json({ success: false, message: "Could not load the maps." });
  }
};

/** GET /api/maps/types — types with their number of published maps, plus the sheet index if there is one. */
exports.listTypes = async (req, res) => {
  try {
    const types = await MapType.findAll({ attributes: TYPE_ATTRS, order: [["sort_order", "ASC"], ["name", "ASC"]], raw: true });
    const counts = await GeoMap.findAll({
      where: { is_published: true, is_sheet_index: false },
      attributes: ["type_id", [fn("COUNT", col("map_id")), "n"]],
      group: ["type_id"],
      raw: true,
    });
    const byId = Object.fromEntries(counts.map((c) => [c.type_id, Number(c.n)]));
    const index = await GeoMap.findOne({
      where: { is_published: true, is_sheet_index: true, pdf_file: { [Op.ne]: null } },
      attributes: ["slug", "title", "title_am", "access_mode"],
      order: [["updated_at", "DESC"]],
    });
    res.json({
      success: true,
      data: types.map((t) => ({ ...t, map_count: byId[t.type_id] || 0 })),
      total: counts.reduce((s, c) => s + Number(c.n), 0),
      sheet_index: index ? index.toJSON() : null,
    });
  } catch (error) {
    console.error("List map types error:", error);
    res.status(500).json({ success: false, message: "Could not load the map types." });
  }
};

/** Streams a stored map PDF (validated file name only). */
const streamPdf = (req, res, file, downloadName, asAttachment) => streamFile(req, res, pdfPath(file), downloadName, asAttachment);

/** GET /api/maps/item/:slug/view (published maps only) */
exports.viewPdf = async (req, res) => {
  try {
    const m = await GeoMap.findOne({ where: { slug: req.params.slug, is_published: true } });
    if (!m || !m.pdf_file) return res.status(404).json({ success: false, message: "The PDF is not available." });
    if (!req.headers.range || req.headers.range.startsWith("bytes=0-")) {
      GeoMap.increment("views_count", { where: { map_id: m.map_id } }).catch(() => undefined);
    }
    streamPdf(req, res, m.pdf_file, `${m.slug}.pdf`, false);
  } catch (error) {
    console.error("View map error:", error);
    res.status(500).json({ success: false, message: "Could not open the PDF." });
  }
};

/** GET /api/maps/item/:slug/download (open-access maps only) */
exports.downloadPdf = async (req, res) => {
  try {
    const m = await GeoMap.findOne({ where: { slug: req.params.slug, is_published: true } });
    if (!m || !m.pdf_file) return res.status(404).json({ success: false, message: "The PDF is not available." });
    if (m.access_mode !== "open_access") {
      return res.status(403).json({ success: false, message: "This map can be viewed online but not downloaded." });
    }
    GeoMap.increment("downloads_count", { where: { map_id: m.map_id } }).catch(() => undefined);
    streamPdf(req, res, m.pdf_file, `${m.slug}.pdf`, true);
  } catch (error) {
    console.error("Download map error:", error);
    res.status(500).json({ success: false, message: "Could not download the PDF." });
  }
};

/* ------------------------------------------------------------------ admin */

/** GET /api/maps/admin/all — every map, drafts included. */
exports.adminList = async (req, res) => {
  try {
    const rows = await GeoMap.findAll({
      include: [withType, { model: User, as: "editor", attributes: ["full_name"] }],
      order: ORDER,
    });
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Admin list maps error:", error);
    res.status(500).json({ success: false, message: "Could not load the maps." });
  }
};

/** GET /api/maps/admin/:id */
exports.adminGet = async (req, res) => {
  try {
    const m = await GeoMap.findByPk(req.params.id, { include: [withType] });
    if (!m) return res.status(404).json({ success: false, message: "Map not found." });
    res.json({ success: true, data: m });
  } catch (error) {
    console.error("Admin get map error:", error);
    res.status(500).json({ success: false, message: "Could not load the map." });
  }
};

/** Thumbnail path from the attachment the client chose (never a client-supplied path). */
async function thumbFields(attachmentId) {
  if (!attachmentId) return { thumb_attachment_id: null, thumb_path: null };
  const a = await Attachment.findByPk(attachmentId);
  if (!a) throw Object.assign(new Error("The preview image was not found. Upload it again."), { status: 400 });
  return { thumb_attachment_id: a.attachment_id, thumb_path: a.file_path_medium || a.file_path_large || a.file_path };
}

async function bodyToFields(body, existing) {
  const nullIfBlank = (v) => (v === "" || v === undefined ? null : v);
  if (body.type_id) {
    const type = await MapType.findByPk(body.type_id);
    if (!type) throw Object.assign(new Error("That map type no longer exists."), { status: 400 });
  }
  if (body.pdf_file && !fs.existsSync(pdfPath(body.pdf_file))) {
    throw Object.assign(new Error("The PDF was not found. Upload it again."), { status: 400 });
  }
  if (body.is_sheet_index && !body.pdf_file) {
    throw Object.assign(new Error("Upload the index map PDF before marking this map as the sheet index."), { status: 400 });
  }
  const slug = await uniqueSlug(body.slug || slugify(body.title), existing?.map_id);
  const publishing = body.is_published && !existing?.is_published;
  return {
    slug,
    title: body.title,
    title_am: nullIfBlank(body.title_am),
    type_id: nullIfBlank(body.type_id),
    scale: nullIfBlank(body.scale),
    coverage: nullIfBlank(body.coverage),
    coverage_am: nullIfBlank(body.coverage_am),
    edition: nullIfBlank(body.edition),
    access_mode: body.access_mode,
    ...(await thumbFields(nullIfBlank(body.thumb_attachment_id))),
    pdf_file: nullIfBlank(body.pdf_file),
    pdf_name: body.pdf_file ? nullIfBlank(body.pdf_name) : null,
    pdf_size: body.pdf_file ? body.pdf_size ?? null : null,
    is_sheet_index: !!body.is_sheet_index,
    is_published: body.is_published,
    published_at: publishing ? new Date() : existing?.published_at ?? null,
    sort_order: body.sort_order ?? 0,
  };
}

/** Only one map is the sheet index: marking another clears the flag elsewhere. */
async function keepOneIndex(map) {
  if (map.is_sheet_index) {
    await GeoMap.update({ is_sheet_index: false }, { where: { is_sheet_index: true, map_id: { [Op.ne]: map.map_id } } });
  }
}

const fail = (res, error, fallback) => {
  if (error.status === 400) return res.status(400).json({ success: false, message: error.message });
  console.error(fallback, error);
  res.status(500).json({ success: false, message: fallback });
};

/** POST /api/maps */
exports.create = async (req, res) => {
  try {
    const fields = await bodyToFields(req.body, null);
    const m = await GeoMap.create({ map_id: uuidv4(), ...fields, updated_by: req.user.user_id });
    await keepOneIndex(m);
    res.status(201).json({ success: true, data: m });
  } catch (error) {
    fail(res, error, "Could not save the map.");
  }
};

/** PUT /api/maps/:id */
exports.update = async (req, res) => {
  try {
    const m = await GeoMap.findByPk(req.params.id);
    if (!m) return res.status(404).json({ success: false, message: "Map not found." });
    const oldPdf = m.pdf_file;
    const fields = await bodyToFields(req.body, m);
    await m.update({ ...fields, updated_by: req.user.user_id });
    await keepOneIndex(m);
    if (oldPdf && oldPdf !== m.pdf_file) removePdf(oldPdf);
    res.json({ success: true, data: m });
  } catch (error) {
    fail(res, error, "Could not save the map.");
  }
};

/** DELETE /api/maps/:id — also removes its PDF. */
exports.remove = async (req, res) => {
  try {
    const m = await GeoMap.findByPk(req.params.id);
    if (!m) return res.status(404).json({ success: false, message: "Map not found." });
    const file = m.pdf_file;
    await m.destroy();
    removePdf(file);
    res.json({ success: true, message: "Map deleted." });
  } catch (error) {
    fail(res, error, "Could not delete the map.");
  }
};

/** POST /api/maps/upload-pdf (field "file"): PDF only, checked by its first bytes. */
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

/** DELETE /api/maps/upload-pdf/:file — removes a PDF uploaded in this visit but not saved. */
exports.discardPdf = async (req, res) => {
  const file = req.params.file;
  if (!PDF_FILE.test(file)) return res.status(400).json({ success: false, message: "Invalid file." });
  const used = await GeoMap.findOne({ where: { pdf_file: file }, attributes: ["map_id"] });
  if (!used) removePdf(file);
  res.json({ success: true });
};

/* ------------------------------------------------------------------ types */

const typeFields = (b) => ({
  name: b.name,
  name_am: b.name_am || null,
  description: b.description || null,
  description_am: b.description_am || null,
  style: b.style,
  sort_order: b.sort_order ?? 0,
});

exports.createType = async (req, res) => {
  try {
    const base = slugify(req.body.name);
    let slug = base;
    for (let n = 2; await MapType.findOne({ where: { slug } }); n++) slug = `${base}-${n}`;
    const t = await MapType.create({ type_id: uuidv4(), slug, ...typeFields(req.body) });
    res.status(201).json({ success: true, data: t });
  } catch (error) {
    fail(res, error, "Could not add the map type.");
  }
};

exports.updateType = async (req, res) => {
  try {
    const t = await MapType.findByPk(req.params.id);
    if (!t) return res.status(404).json({ success: false, message: "Map type not found." });
    await t.update(typeFields(req.body));
    res.json({ success: true, data: t });
  } catch (error) {
    fail(res, error, "Could not save the map type.");
  }
};

/** Maps of a deleted type stay, without a type (and off the public page until given one). */
exports.deleteType = async (req, res) => {
  try {
    const t = await MapType.findByPk(req.params.id);
    if (!t) return res.status(404).json({ success: false, message: "Map type not found." });
    await t.destroy();
    res.json({ success: true, message: "Map type deleted." });
  } catch (error) {
    fail(res, error, "Could not delete the map type.");
  }
};
