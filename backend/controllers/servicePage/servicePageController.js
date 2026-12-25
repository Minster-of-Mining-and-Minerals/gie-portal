"use strict";

const { ServicePage, User } = require("../../models");

const PUBLIC_ATTRS = ["service_page_id", "section", "slug", "title", "summary", "content", "sort_order", "updated_at"];

/** GET /api/service-pages?section=services : list of pages (public). */
const listServicePages = async (req, res) => {
  try {
    const where = {};
    if (typeof req.query.section === "string" && /^[a-z0-9-]{1,80}$/.test(req.query.section)) {
      where.section = req.query.section;
    }
    const pages = await ServicePage.findAll({
      where,
      attributes: PUBLIC_ATTRS,
      include: [{ model: User, as: "editor", attributes: ["full_name"] }],
      order: [
        ["section", "ASC"],
        ["sort_order", "ASC"],
      ],
    });
    return res.json({ success: true, data: pages });
  } catch (error) {
    console.error("List service pages error:", error);
    return res.status(500).json({ success: false, message: "Could not load service pages." });
  }
};

/** GET /api/service-pages/:section/:slug : one page (public). */
const getServicePage = async (req, res) => {
  try {
    const { section, slug } = req.params;
    const page = await ServicePage.findOne({ where: { section, slug }, attributes: PUBLIC_ATTRS });
    if (!page) return res.status(404).json({ success: false, message: "Service page not found." });
    return res.json({ success: true, data: page });
  } catch (error) {
    console.error("Get service page error:", error);
    return res.status(500).json({ success: false, message: "Could not load the service page." });
  }
};

/** PUT /api/service-pages/:section/:slug : replace a page's title, summary and content (admin). */
const updateServicePage = async (req, res) => {
  try {
    const { section, slug } = req.params;
    const page = await ServicePage.findOne({ where: { section, slug } });
    if (!page) return res.status(404).json({ success: false, message: "Service page not found." });

    const { title, summary, content } = req.body;
    await page.update({ title, summary, content, updated_by: req.user?.user_id ?? null });

    return res.json({ success: true, message: "Service page saved.", data: page });
  } catch (error) {
    console.error("Update service page error:", error);
    return res.status(500).json({ success: false, message: "Could not save the service page." });
  }
};

module.exports = { listServicePages, getServicePage, updateServicePage };
