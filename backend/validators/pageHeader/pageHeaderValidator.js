"use strict";

const Joi = require("joi");
const headerImage = require("../headerImage");

/* A page header: English is required, Amharic may be empty (the website then shows the English). */
const KEY = /^[a-z0-9-]{1,60}$/;
const str = (max) => Joi.string().trim().max(max);

const updatePageHeaderSchema = Joi.object({
  title: Joi.object({ en: str(120).min(1).required(), am: str(120).allow("").required() }).required(),
  summary: Joi.object({ en: str(300).min(1).required(), am: str(300).allow("").required() }).required(),
  image: headerImage.allow(null).optional(),
});

exports.validatePageHeaderKey = (req, res, next) => {
  if (!KEY.test(req.params.key || "")) {
    return res.status(400).json({ success: false, message: "Invalid page." });
  }
  next();
};

exports.validateUpdatePageHeader = (req, res, next) => {
  const { error, value } = updatePageHeaderSchema.validate(req.body, { abortEarly: true, convert: true });
  if (error) {
    const field = error.details[0].path.join(".");
    const messages = {
      "title.en": "Add an English title (up to 120 characters).",
      "title.am": "The Amharic title can be up to 120 characters.",
      "summary.en": "Add an English description (up to 300 characters).",
      "summary.am": "The Amharic description can be up to 300 characters.",
    };
    return res.status(400).json({ success: false, message: messages[field] ?? error.details[0].message });
  }
  req.body = value;
  next();
};
