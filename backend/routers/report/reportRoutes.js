"use strict";

const express = require("express");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const { v4: uuidv4 } = require("uuid");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");
const c = require("../../controllers/report/reportController");
const { validateReport, validateReportType } = require("../../validators/report/reportValidator");

const router = express.Router();

// PDFs only, up to 200 MB (scanned reports are large); the controller also checks the file's first bytes.
const tmpDir = path.join(__dirname, "../../uploads/temp");
fs.mkdirSync(tmpDir, { recursive: true });
const pdfUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, tmpDir),
    filename: (req, file, cb) => cb(null, `${uuidv4()}.pdf`),
  }),
  fileFilter: (req, file, cb) =>
    file.mimetype === "application/pdf" ? cb(null, true) : cb(Object.assign(new Error("Only PDF files can be uploaded."), { status: 400, expose: true })),
  limits: { fileSize: 200 * 1024 * 1024, files: 1 },
});
const handlePdf = (req, res, next) =>
  pdfUpload.single("file")(req, res, (err) => {
    if (!err) return next();
    const message = err.code === "LIMIT_FILE_SIZE" ? "The PDF is larger than 200 MB." : err.message || "Could not upload the PDF.";
    res.status(400).json({ success: false, message });
  });

/** Allowed when the user has either permission (uploading is part of adding and of editing). */
const anyPermission = (...perms) => (req, res, next) =>
  perms.some((p) => req.user?.permissions?.includes(p))
    ? next()
    : res.status(403).json({ success: false, message: "Access denied." });

const isId = (req, res, next) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(req.params.id)
    ? next()
    : res.status(400).json({ success: false, message: "Invalid id." });
const isSlug = (req, res, next) =>
  /^[a-z0-9-]{1,160}$/.test(req.params.slug) ? next() : res.status(404).json({ success: false, message: "Report not found." });

/**
 * @swagger
 * tags:
 *   - name: Reports
 *     description: Reports (/products/reports)
 */

// ---------- public
router.get("/", c.listPublished);
router.get("/filters", c.listFilters);
router.get("/item/:slug", isSlug, c.getPublished);
router.get("/item/:slug/view", isSlug, c.viewPdf);
router.get("/item/:slug/download", isSlug, c.downloadPdf);

// ---------- admin: types
router.post("/types", authenticateToken, checkPermission("reports", "update"), validateReportType, c.createType);
router.put("/types/:id", authenticateToken, checkPermission("reports", "update"), isId, validateReportType, c.updateType);
router.delete("/types/:id", authenticateToken, checkPermission("reports", "delete"), isId, c.deleteType);

// ---------- admin: PDFs
router.post("/upload-pdf", authenticateToken, anyPermission("reports:create", "reports:update"), handlePdf, c.uploadPdf);
router.delete("/upload-pdf/:file", authenticateToken, anyPermission("reports:create", "reports:update"), c.discardPdf);

// ---------- admin: reports
router.get("/admin/all", authenticateToken, checkPermission("reports", "read"), c.adminList);
router.get("/admin/:id", authenticateToken, checkPermission("reports", "read"), isId, c.adminGet);
router.post("/", authenticateToken, checkPermission("reports", "create"), validateReport, c.create);
router.put("/:id", authenticateToken, checkPermission("reports", "update"), isId, validateReport, c.update);
router.delete("/:id", authenticateToken, checkPermission("reports", "delete"), isId, c.remove);

module.exports = router;
