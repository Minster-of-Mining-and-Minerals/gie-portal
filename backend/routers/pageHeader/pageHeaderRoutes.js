"use strict";

const express = require("express");
const router = express.Router();

const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");
const { listPageHeaders, getPageHeader, updatePageHeader } = require("../../controllers/pageHeader/pageHeaderController");
const { validatePageHeaderKey, validateUpdatePageHeader } = require("../../validators/pageHeader/pageHeaderValidator");

// Public: the website reads these.
router.get("/", listPageHeaders);
router.get("/:key", validatePageHeaderKey, getPageHeader);

// Admin: edit an existing header. Headers belong to fixed site pages, so there is no create or delete.
router.put(
  "/:key",
  authenticateToken,
  checkPermission("page_headers", "update"),
  validatePageHeaderKey,
  validateUpdatePageHeader,
  updatePageHeader,
);

/**
 * @swagger
 * tags:
 *   name: PageHeaders
 *   description: Title, description and title photo in the header of the About, Products, News and Contact pages
 *
 * /api/page-headers:
 *   get:
 *     tags: [PageHeaders]
 *     summary: List page headers
 *     responses:
 *       200: { description: List of headers }
 *
 * /api/page-headers/{key}:
 *   get:
 *     tags: [PageHeaders]
 *     summary: Get one page header
 *     parameters:
 *       - { in: path, name: key, required: true, schema: { type: string, example: about } }
 *     responses:
 *       200: { description: The header }
 *       404: { description: Not found }
 *   put:
 *     tags: [PageHeaders]
 *     summary: Update a page header (needs page_headers:update)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: key, required: true, schema: { type: string } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, summary]
 *             properties:
 *               title: { type: object, properties: { en: { type: string }, am: { type: string } } }
 *               summary: { type: object, properties: { en: { type: string }, am: { type: string } } }
 *               image: { type: object, nullable: true, properties: { src: { type: string }, attachment_id: { type: string } } }
 *     responses:
 *       200: { description: Saved }
 *       400: { description: Invalid text }
 *       403: { description: Missing permission }
 */

module.exports = router;
