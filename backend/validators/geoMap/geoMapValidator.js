"use strict";

const Joi = require("joi");

/* Geological maps and their types. Strings are trimmed; unknown keys are rejected. */

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const opt = (max) => Joi.string().trim().max(max).allow("", null);
const STYLES = ["geology", "hydro", "hazard", "geophys", "geochem", "mineral"];

const mapSchema = Joi.object({
  title: Joi.string().trim().min(1).max(300).required(),
  title_am: opt(300),
  slug: Joi.string().trim().lowercase().max(160).pattern(SLUG).allow("", null)
    .messages({ "string.pattern.base": "The web address may use only lowercase letters, numbers and hyphens." }),
  type_id: Joi.string().guid().allow(null, ""),
  scale: opt(80),
  coverage: opt(200),
  coverage_am: opt(200),
  edition: opt(200),
  access_mode: Joi.string().valid("open_access", "online_only").required(),
  thumb_attachment_id: Joi.string().guid().allow(null, ""),
  // Set by the server from the uploaded PDF; the client passes back what /upload-pdf returned.
  pdf_file: Joi.string().trim().pattern(/^[0-9a-f-]{36}\.pdf$/).allow(null, ""),
  pdf_name: opt(255),
  pdf_size: Joi.number().integer().min(0).allow(null),
  is_sheet_index: Joi.boolean().default(false),
  is_published: Joi.boolean().required(),
  sort_order: Joi.number().integer().min(0).max(10000).default(0),
});

const typeSchema = Joi.object({
  name: Joi.string().trim().min(1).max(120).required(),
  name_am: opt(120),
  description: opt(400),
  description_am: opt(400),
  style: Joi.string().valid(...STYLES).required(),
  sort_order: Joi.number().integer().min(0).max(1000).default(0),
});

const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: true, convert: true });
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  req.body = value;
  next();
};

exports.validateMap = validate(mapSchema);
exports.validateMapType = validate(typeSchema);
