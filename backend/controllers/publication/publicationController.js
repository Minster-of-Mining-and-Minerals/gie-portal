"use strict";

const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const { Op, fn, col } = require("sequelize");
const { Publication, PublicationCategory, Attachment, User } = require("../../models");
const { moveFileSync } = require("../../utils/fileMove");
const { storedUploadName } = require("../../utils/uploadName");

/** PDFs are kept outside /uploads so they are only reachable through view/download below. */
const STORAGE_DIR = path.resolve(__dirname, "../../storage/publications");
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
    .slice(0, 120) || "publication";

async function uniqueSlug(base, exceptId) {
  let slug = base;
  for (let n = 2; ; n++) {
    const clash = await Publication.findOne({
      where: { slug, ...(exceptId ? { publication_id: { [Op.ne]: exceptId } } : {}) },
      attributes: ["publication_id"],
    });
    if (!clash) return slug;
    slug = `${base}-${n}`;
  }
}

const PUBLIC_ATTRS = [
  "publication_id", "slug", "title", "title_am", "summary", "summary_am", "category_id", "year", "page_count",
  "language", "authors", "reference_number", "access_mode", "cover_path", "published_at", "created_at",
];
const withCategory = { model: PublicationCategory, as: "category", attributes: ["category_id", "slug", "name", "name_am", "sort_order"] };

/** Public JSON for one publication: no storage details, just whether a PDF exists. */
const toPublic = (p) => {
  const j = p.toJSON();
  const out = {};
  for (const k of PUBLIC_ATTRS) out[k] = j[k];
  out.category = j.category || null;
  out.has_pdf = !!j.pdf_file;
  return out;
};

const SORTS = {
  newest: [["year", "DESC NULLS LAST"], ["published_at", "DESC"]],
  oldest: [["year", "ASC NULLS LAST"], ["published_at", "ASC"]],
  title: [["title", "ASC"]],
};

/* ------------------------------------------------------------------ public */

/** GET /api/publications?search=&category=a,b&access=&language=en,am&sort=&page=&limit= */
exports.listPublished = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const where = { is_published: true };

    const search = String(req.query.search || "").trim().slice(0, 100);
    if (search) {
      const like = { [Op.iLike]: `%${search.replace(/[%_\\]/g, "\\$&")}%` };
      where[Op.or] = [{ title: like }, { title_am: like }, { authors: like }, { reference_number: like }];
    }
    if (req.query.access === "open_access" || req.query.access === "online_only") where.access_mode = req.query.access;
    const langs = String(req.query.language || "").split(",").filter((l) => ["en", "am"].includes(l));
    if (langs.length === 1) where.language = { [Op.in]: [langs[0], "en/am"] };

    const cats = String(req.query.category || "").split(",").map((s) => s.trim()).filter((s) => /^[a-z0-9-]{1,80}$/.test(s));
    const include = [{ ...withCategory, ...(cats.length ? { where: { slug: { [Op.in]: cats } }, required: true } : {}) }];

    const { rows, count } = await Publication.findAndCountAll({
      where,
      include,
      order: SORTS[req.query.sort] || SORTS.newest,
      limit,
      offset: (page - 1) * limit,
      distinct: true,
    });

    res.json({
      success: true,
      data: rows.map(toPublic),
      meta: { total: count, page, limit, totalPages: Math.max(1, Math.ceil(count / limit)) },
    });
  } catch (error) {
    console.error("List publications error:", error);
    res.status(500).json({ success: false, message: "Could not load publications." });
  }
};

/** GET /api/publications/item/:slug */
exports.getPublished = async (req, res) => {
  try {
    const p = await Publication.findOne({ where: { slug: req.params.slug, is_published: true }, include: [withCategory] });
    if (!p) return res.status(404).json({ success: false, message: "Publication not found." });
    // Up to four other titles from the same series, newest first, for "More from this series".
    const related = p.category_id
      ? await Publication.findAll({
          where: { is_published: true, category_id: p.category_id, publication_id: { [Op.ne]: p.publication_id } },
          include: [withCategory],
          order: SORTS.newest,
          limit: 4,
        })
      : [];
    const data = toPublic(p);
    data.pdf_size = p.pdf_file ? Number(p.pdf_size) || null : null;
    res.json({ success: true, data, related: related.map(toPublic) });
  } catch (error) {
    console.error("Get publication error:", error);
    res.status(500).json({ success: false, message: "Could not load the publication." });
  }
};

/** Streams the PDF with Range support (browsers' PDF viewers request ranges). */
function streamPdf(req, res, file, downloadName, asAttachment) {
  const full = pdfPath(file);
  if (!full || !fs.existsSync(full)) return res.status(404).json({ success: false, message: "The PDF is not available." });
  const size = fs.statSync(full).size;
  const safeName = downloadName.replace(/[^\w.-]+/g, "_");
  res.set({
    "Content-Type": "application/pdf",
    "Accept-Ranges": "bytes",
    "Content-Disposition": `${asAttachment ? "attachment" : "inline"}; filename="${safeName}"`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, max-age=300",
  });
  const range = req.headers.range;
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range);
    let start = m && m[1] ? parseInt(m[1], 10) : 0;
    let end = m && m[2] ? parseInt(m[2], 10) : size - 1;
    if (m && !m[1] && m[2]) { start = size - parseInt(m[2], 10); end = size - 1; }
    if (!m || start > end || start < 0 || end >= size) {
      res.set("Content-Range", `bytes */${size}`);
      return res.status(416).end();
    }
    res.status(206).set({ "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": end - start + 1 });
    return fs.createReadStream(full, { start, end }).pipe(res);
  }
  res.set("Content-Length", size);
  fs.createReadStream(full).pipe(res);
}

/** GET /api/publications/item/:slug/view (published titles only) */
exports.viewPdf = async (req, res) => {
  try {
    const p = await Publication.findOne({ where: { slug: req.params.slug, is_published: true } });
    if (!p || !p.pdf_file) return res.status(404).json({ success: false, message: "The PDF is not available." });
    if (!req.headers.range || req.headers.range.startsWith("bytes=0-")) {
      Publication.increment("views_count", { where: { publication_id: p.publication_id } }).catch(() => undefined);
    }
    streamPdf(req, res, p.pdf_file, `${p.slug}.pdf`, false);
  } catch (error) {
    console.error("View publication error:", error);
    res.status(500).json({ success: false, message: "Could not open the PDF." });
  }
};

/** GET /api/publications/item/:slug/download (open-access titles only) */
exports.downloadPdf = async (req, res) => {
  try {
    const p = await Publication.findOne({ where: { slug: req.params.slug, is_published: true } });
    if (!p || !p.pdf_file) return res.status(404).json({ success: false, message: "The PDF is not available." });
    if (p.access_mode !== "open_access") {
      return res.status(403).json({ success: false, message: "This title can be read online but not downloaded." });
    }
    Publication.increment("downloads_count", { where: { publication_id: p.publication_id } }).catch(() => undefined);
    streamPdf(req, res, p.pdf_file, `${p.slug}.pdf`, true);
  } catch (error) {
    console.error("Download publication error:", error);
    res.status(500).json({ success: false, message: "Could not download the PDF." });
  }
};

/* ------------------------------------------------------------------ admin */

/** GET /api/publications/admin/all — every title, drafts included. */
exports.adminList = async (req, res) => {
  try {
    const rows = await Publication.findAll({
      include: [withCategory, { model: User, as: "editor", attributes: ["full_name"] }],
      order: [["updated_at", "DESC"]],
    });
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Admin list publications error:", error);
    res.status(500).json({ success: false, message: "Could not load publications." });
  }
};

/** GET /api/publications/admin/:id */
exports.adminGet = async (req, res) => {
  try {
    const p = await Publication.findByPk(req.params.id, { include: [withCategory] });
    if (!p) return res.status(404).json({ success: false, message: "Publication not found." });
    res.json({ success: true, data: p });
  } catch (error) {
    console.error("Admin get publication error:", error);
    res.status(500).json({ success: false, message: "Could not load the publication." });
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
  if (body.category_id) {
    const cat = await PublicationCategory.findByPk(body.category_id);
    if (!cat) throw Object.assign(new Error("That series no longer exists."), { status: 400 });
  }
  if (body.pdf_file && !fs.existsSync(pdfPath(body.pdf_file))) {
    throw Object.assign(new Error("The PDF was not found. Upload it again."), { status: 400 });
  }
  const slug = await uniqueSlug(body.slug || slugify(body.title), existing?.publication_id);
  const publishing = body.is_published && !existing?.is_published;
  return {
    slug,
    title: body.title,
    title_am: nullIfBlank(body.title_am),
    summary: nullIfBlank(body.summary),
    summary_am: nullIfBlank(body.summary_am),
    category_id: nullIfBlank(body.category_id),
    year: body.year ?? null,
    page_count: body.page_count ?? null,
    language: body.language,
    authors: nullIfBlank(body.authors),
    reference_number: nullIfBlank(body.reference_number),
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

/** POST /api/publications */
exports.create = async (req, res) => {
  try {
    if (req.body.is_published && !req.body.pdf_file) {
      return res.status(400).json({ success: false, message: "Upload the PDF before publishing." });
    }
    const fields = await bodyToFields(req.body, null);
    const p = await Publication.create({ publication_id: uuidv4(), ...fields, updated_by: req.user.user_id });
    res.status(201).json({ success: true, data: p });
  } catch (error) {
    fail(res, error, "Could not save the publication.");
  }
};

/** PUT /api/publications/:id */
exports.update = async (req, res) => {
  try {
    const p = await Publication.findByPk(req.params.id);
    if (!p) return res.status(404).json({ success: false, message: "Publication not found." });
    if (req.body.is_published && !req.body.pdf_file) {
      return res.status(400).json({ success: false, message: "Upload the PDF before publishing." });
    }
    const oldPdf = p.pdf_file;
    const fields = await bodyToFields(req.body, p);
    await p.update({ ...fields, updated_by: req.user.user_id });
    if (oldPdf && oldPdf !== p.pdf_file) removePdf(oldPdf);
    res.json({ success: true, data: p });
  } catch (error) {
    fail(res, error, "Could not save the publication.");
  }
};

/** DELETE /api/publications/:id — also removes its PDF. */
exports.remove = async (req, res) => {
  try {
    const p = await Publication.findByPk(req.params.id);
    if (!p) return res.status(404).json({ success: false, message: "Publication not found." });
    const file = p.pdf_file;
    await p.destroy();
    removePdf(file);
    res.json({ success: true, message: "Publication deleted." });
  } catch (error) {
    fail(res, error, "Could not delete the publication.");
  }
};

/** POST /api/publications/upload-pdf (field "file"): PDF only, checked by its first bytes. */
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

/** DELETE /api/publications/upload-pdf/:file — removes a PDF uploaded in this visit but not saved. */
exports.discardPdf = async (req, res) => {
  const file = req.params.file;
  if (!PDF_FILE.test(file)) return res.status(400).json({ success: false, message: "Invalid file." });
  const used = await Publication.findOne({ where: { pdf_file: file }, attributes: ["publication_id"] });
  if (!used) removePdf(file);
  res.json({ success: true });
};

/* ------------------------------------------------------------------ series */

/** GET /api/publications/categories — with the number of published titles in each. */
exports.listCategories = async (req, res) => {
  try {
    const cats = await PublicationCategory.findAll({ order: [["sort_order", "ASC"], ["name", "ASC"]], raw: true });
    const counts = await Publication.findAll({
      where: { is_published: true },
      attributes: ["category_id", [fn("COUNT", col("publication_id")), "n"]],
      group: ["category_id"],
      raw: true,
    });
    const byId = Object.fromEntries(counts.map((c) => [c.category_id, Number(c.n)]));
    const total = counts.reduce((s, c) => s + Number(c.n), 0);
    res.json({ success: true, data: cats.map((c) => ({ ...c, publication_count: byId[c.category_id] || 0 })), total });
  } catch (error) {
    console.error("List categories error:", error);
    res.status(500).json({ success: false, message: "Could not load the series." });
  }
};

exports.createCategory = async (req, res) => {
  try {
    const base = slugify(req.body.name);
    let slug = base;
    for (let n = 2; await PublicationCategory.findOne({ where: { slug } }); n++) slug = `${base}-${n}`;
    const c = await PublicationCategory.create({ category_id: uuidv4(), slug, ...req.body, name_am: req.body.name_am || null });
    res.status(201).json({ success: true, data: c });
  } catch (error) {
    fail(res, error, "Could not add the series.");
  }
};

exports.updateCategory = async (req, res) => {
  try {
    const c = await PublicationCategory.findByPk(req.params.id);
    if (!c) return res.status(404).json({ success: false, message: "Series not found." });
    await c.update({ ...req.body, name_am: req.body.name_am || null });
    res.json({ success: true, data: c });
  } catch (error) {
    fail(res, error, "Could not save the series.");
  }
};

/** Titles in a deleted series stay, without a series. */
exports.deleteCategory = async (req, res) => {
  try {
    const c = await PublicationCategory.findByPk(req.params.id);
    if (!c) return res.status(404).json({ success: false, message: "Series not found." });
    await c.destroy();
    res.json({ success: true, message: "Series deleted." });
  } catch (error) {
    fail(res, error, "Could not delete the series.");
  }
};
