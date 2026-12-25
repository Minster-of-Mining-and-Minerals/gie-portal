"use strict";

const express = require("express");
const router = express.Router();

const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");
const { listServicePages, getServicePage, updateServicePage } = require("../../controllers/servicePage/servicePageController");
const { validateServicePageParams, validateUpdateServicePage } = require("../../validators/servicePage/servicePageValidator");

// Public: the website reads these.
router.get("/", listServicePages);
router.get("/:section/:slug", validateServicePageParams, getServicePage);

// Admin: edit an existing page. Pages are tied to fixed site routes, so there is no create or delete.
router.put(
  "/:section/:slug",
  authenticateToken,
  checkPermission("service_pages", "update"),
  validateServicePageParams,
  validateUpdateServicePage,
  updateServicePage,
);

/**
 * @swagger
 * tags:
 *   name: ServicePages
 *   description: Content of the Services section pages (/services/<slug>)
 *
 * /api/service-pages:
 *   get:
 *     tags: [ServicePages]
 *     summary: List service pages
 *     parameters:
 *       - in: query
 *         name: section
 *         schema: { type: string, example: services }
 *     responses:
 *       200: { description: List of pages }
 *
 * /api/service-pages/{section}/{slug}:
 *   get:
 *     tags: [ServicePages]
 *     summary: Get one service page
 *     parameters:
 *       - { in: path, name: section, required: true, schema: { type: string, example: services } }
 *       - { in: path, name: slug, required: true, schema: { type: string, example: drilling } }
 *     responses:
 *       200: { description: The page }
 *       404: { description: Not found }
 *   put:
 *     tags: [ServicePages]
 *     summary: Update a service page (needs service_pages:update)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: section, required: true, schema: { type: string } }
 *       - { in: path, name: slug, required: true, schema: { type: string } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, summary, content]
 *     responses:
 *       200: { description: Saved }
 *       400: { description: Invalid content }
 *       403: { description: Missing permission }
 */

module.exports = router;
