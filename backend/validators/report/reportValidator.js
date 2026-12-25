"use strict";

const Joi = require("joi");

/* Reports and their types. Strings are trimmed; unknown keys are rejected. */

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const opt = (max) => Joi.string().trim().max(max).allow("", null);
const COLORS = ["gold", "indigo", "earth", "dark", "slate"];

const reportSchema = Joi.object({
  title: Joi.string().trim().min(1).max(400).required(),
  title_am: opt(400),
  slug: Joi.string().trim().lowercase().max(160).pattern(SLUG).allow("", null)
    .messages({ "string.pattern.base": "The web address may use only lowercase letters, numbers and hyphens." }),
  type_id: Joi.string().guid().allow(null, ""),
  area: opt(200),
  area_am: opt(200),
  region: opt(80),
  year: Joi.number().integer().min(1900).max(2100).allow(null)
    .messages({ "number.min": "Enter the year as four digits, for example 2019.", "number.max": "Enter the year as four digits, for example 2019." }),
  report_number: opt(60),
  authors: opt(500),
  pages: Joi.number().integer().min(1).max(100000).allow(null),
  abstract: opt(20000),
  abstract_am: opt(20000),
  contents: opt(5000),
  access_mode: Joi.string().valid("open_access", "online_only").required(),
  cover_attachment_id: Joi.string().guid().allow(null, ""),
  // Set by the server from the uploaded PDF; the client passes back what /upload-pdf returned.
  pdf_file: Joi.string().trim().pattern(/^[0-9a-f-]{36}\.pdf$/).allow(null, ""),
  pdf_name: opt(255),
  pdf_size: Joi.number().integer().min(0).allow(null),
  is_published: Joi.boolean().required(),
});

const typeSchema = Joi.object({
  name: Joi.string().trim().min(1).max(120).required(),
  name_am: opt(120),
  description: opt(400),
  description_am: opt(400),
  color: Joi.string().valid(...COLORS).required(),
  sort_order: Joi.number().integer().min(0).max(1000).default(0),
});

const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: true, convert: true });
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  req.body = value;
  next();
};

exports.validateReport = validate(reportSchema);
exports.validateReportType = validate(typeSchema);
