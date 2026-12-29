"use strict";

const { PageHeader, User } = require("../../models");

const PUBLIC_ATTRS = ["page_key", "title", "summary", "image", "sort_order", "updated_at"];

/** GET /api/page-headers : every header (public; the website reads these). */
const listPageHeaders = async (req, res) => {
  try {
    const headers = await PageHeader.findAll({
      attributes: PUBLIC_ATTRS,
      include: [{ model: User, as: "editor", attributes: ["full_name"] }],
      order: [["sort_order", "ASC"]],
    });
    return res.json({ success: true, data: headers });
  } catch (error) {
    console.error("List page headers error:", error);
    return res.status(500).json({ success: false, message: "Could not load the page headers." });
  }
};

/** GET /api/page-headers/:key : one header (public). */
const getPageHeader = async (req, res) => {
  try {
    const header = await PageHeader.findByPk(req.params.key, { attributes: PUBLIC_ATTRS });
    if (!header) return res.status(404).json({ success: false, message: "Page header not found." });
    return res.json({ success: true, data: header });
  } catch (error) {
    console.error("Get page header error:", error);
    return res.status(500).json({ success: false, message: "Could not load the page header." });
  }
};

/** PUT /api/page-headers/:key : change a header's title, summary and photo (admin). */
const updatePageHeader = async (req, res) => {
  try {
    const header = await PageHeader.findByPk(req.params.key);
    if (!header) return res.status(404).json({ success: false, message: "Page header not found." });

    const { title, summary, image } = req.body;
    // image: null goes back to the built-in photo; left out, the saved photo is kept.
    await header.update({ title, summary, ...(image !== undefined && { image }), updated_by: req.user?.user_id ?? null });

    return res.json({ success: true, message: "Page header saved.", data: header });
  } catch (error) {
    console.error("Update page header error:", error);
    return res.status(500).json({ success: false, message: "Could not save the page header." });
  }
};

module.exports = { listPageHeaders, getPageHeader, updatePageHeader };
