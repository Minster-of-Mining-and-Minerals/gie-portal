"use strict";

const Joi = require("joi");

/* Publications and their series. Strings are trimmed; unknown keys are rejected. */

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const opt = (max) => Joi.string().trim().max(max).allow("", null);
const thisYear = new Date().getFullYear();

const publicationSchema = Joi.object({
  title: Joi.string().trim().min(1).max(300).required(),
  title_am: opt(300),
  slug: Joi.string().trim().lowercase().max(160).pattern(SLUG).allow("", null)
    .messages({ "string.pattern.base": "The web address may use only lowercase letters, numbers and hyphens." }),
  summary: opt(4000),
  summary_am: opt(4000),
  category_id: Joi.string().guid().allow(null, ""),
  year: Joi.number().integer().min(1900).max(thisYear + 1).allow(null),
  page_count: Joi.number().integer().min(1).max(20000).allow(null),
  language: Joi.string().valid("en", "am", "en/am").required(),
  authors: opt(300),
  reference_number: opt(80),
  access_mode: Joi.string().valid("open_access", "online_only").required(),
  cover_attachment_id: Joi.string().guid().allow(null, ""),
  // Set by the server from the uploaded PDF; the client passes back what /upload-pdf returned.
  pdf_file: Joi.string().trim().pattern(/^[0-9a-f-]{36}\.pdf$/).allow(null, ""),
  pdf_name: opt(255),
  pdf_size: Joi.number().integer().min(0).allow(null),
  is_published: Joi.boolean().required(),
});

const categorySchema = Joi.object({
  name: Joi.string().trim().min(1).max(120).required(),
  name_am: opt(120),
  sort_order: Joi.number().integer().min(0).max(1000).default(0),
});

const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: true, convert: true });
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  req.body = value;
  next();
};

exports.validatePublication = validate(publicationSchema);
exports.validateCategory = validate(categorySchema);
