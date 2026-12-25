"use strict";

const Joi = require("joi");

/*
 * Shape of a service page. Mirrors SectionPageContent / SectionDetails in
 * frontend/src/lib/gie-sections.ts. Every details block is optional.
 * Strings are trimmed; unknown keys are rejected so stray data never reaches the public page.
 */

const str = (max) => Joi.string().trim().max(max);
const reqStr = (max) => str(max).min(1).required();
const bilingual = Joi.object({ en: reqStr(200), am: str(200).allow("").required() });
const bilingualLong = Joi.object({ en: reqStr(600), am: str(600).allow("").required() });

// Images: a site path ("/services/...") or an uploaded attachment path ("uploads/...").
const imageSrc = Joi.string()
  .trim()
  .max(400)
  .pattern(/^(\/[A-Za-z0-9._\-/]+|uploads\/[A-Za-z0-9._\-/]+)$/)
  .messages({ "string.pattern.base": "Image path must be a site path or an uploaded file." });
const image = Joi.object({
  src: imageSrc.required(),
  alt: reqStr(200),
  attachment_id: Joi.string().guid().optional(),
});

const ICONS = ["flask", "gem", "wrench", "drill", "chart", "droplet", "map", "wave", "file", "flame", "alert", "users"];
const CONTACT_ICONS = ["phone", "mail", "pin"];

const details = Joi.object({
  introFigure: image.keys({ caption: str(200).allow("") }),
  stats: Joi.array().max(8).items(Joi.object({ value: reqStr(40), label: reqStr(120) })),
  chips: Joi.object({ title: reqStr(120), items: Joi.array().min(1).max(20).items(reqStr(60)).required() }),
  gallery: Joi.array().max(24).items(image),
  cards: Joi.object({
    title: reqStr(120),
    items: Joi.array()
      .min(1)
      .max(12)
      .items(Joi.object({ title: reqStr(120), text: reqStr(400), icon: Joi.string().valid(...ICONS).required() }))
      .required(),
  }),
  table: Joi.object({
    title: reqStr(120),
    intro: str(400).allow(""),
    columns: Joi.array().min(1).max(6).items(reqStr(60)).required(),
    rows: Joi.array().max(60).items(Joi.array().min(1).max(6).items(str(300).allow(""))).required(),
  }),
  checklist: Joi.object({
    title: reqStr(120),
    intro: str(300).allow(""),
    items: Joi.array().min(1).max(20).items(reqStr(300)).required(),
  }),
  contact: Joi.object({
    title: reqStr(120),
    items: Joi.array()
      .min(1)
      .max(8)
      .items(
        Joi.object({
          label: reqStr(60),
          value: reqStr(200),
          // Only phone, email and web links, never script URLs.
          href: Joi.string().trim().max(300).pattern(/^(tel:|mailto:|https?:\/\/)/).allow(""),
          icon: Joi.string().valid(...CONTACT_ICONS).required(),
        }),
      )
      .required(),
  }),
  sideList: Joi.object({
    title: reqStr(120),
    items: Joi.array().min(1).max(20).items(reqStr(200)).required(),
    image: image.optional().allow(null),
  }),
  steps: Joi.object({
    title: reqStr(120),
    intro: str(300).allow(""),
    items: Joi.array()
      .min(1)
      .max(8)
      .items(
        Joi.object({
          label: reqStr(60),
          entries: Joi.array()
            .min(1)
            .max(6)
            .items(Joi.object({ title: reqStr(120), text: str(200).allow("") }))
            .required(),
        }),
      )
      .required(),
  }),
  callout: Joi.object({
    title: reqStr(120),
    image: image.required(),
    items: Joi.array()
      .min(1)
      .max(8)
      .items(Joi.object({ title: reqStr(120), text: str(200).allow(""), icon: Joi.string().valid(...ICONS).required() }))
      .required(),
  }),
  audience: Joi.object({ title: reqStr(120), items: Joi.array().min(1).max(12).items(reqStr(80)).required() }),
  band: Joi.object({ image: image.required() }),
  departments: Joi.object({
    title: reqStr(120),
    intro: str(300).allow(""),
    items: Joi.array()
      .min(1)
      .max(12)
      .items(
        Joi.object({
          title: reqStr(120),
          icon: Joi.string().valid(...ICONS).required(),
          items: Joi.array().min(1).max(12).items(reqStr(200)).required(),
        }),
      )
      .required(),
  }),
  strip: Joi.object({
    title: reqStr(120),
    text: str(200).allow(""),
    icon: Joi.string().valid(...ICONS).required(),
    items: Joi.array().min(1).max(12).items(reqStr(60)).required(),
  }),
  links: Joi.object({
    title: reqStr(120),
    items: Joi.array()
      .min(1)
      .max(6)
      .items(
        Joi.object({
          title: reqStr(120),
          text: str(200).allow(""),
          // Pages on this site only, e.g. "/services/drilling".
          href: Joi.string()
            .trim()
            .max(200)
            .pattern(/^\/(?!\/)[a-z0-9\-/]*$/)
            .required()
            .messages({ "string.pattern.base": "Links must be a page on this site, e.g. /services/drilling." }),
        }),
      )
      .required(),
  }),
});

const updateServicePageSchema = Joi.object({
  title: bilingual.required(),
  summary: bilingualLong.required(),
  content: Joi.object({
    intro: Joi.array().min(1).max(10).items(reqStr(2000)).required(),
    highlightsTitle: reqStr(120),
    highlights: Joi.array()
      .max(12)
      .items(Joi.object({ title: reqStr(120), text: str(400).allow("") }))
      .required(),
    details: details.optional(),
  }).required(),
});

const SLUG = /^[a-z0-9-]{1,80}$/;

exports.validateServicePageParams = (req, res, next) => {
  const { section, slug } = req.params;
  if (!SLUG.test(section || "") || !SLUG.test(slug || "")) {
    return res.status(400).json({ success: false, message: "Invalid section or page." });
  }
  next();
};

exports.validateUpdateServicePage = (req, res, next) => {
  const { error, value } = updateServicePageSchema.validate(req.body, {
    abortEarly: true,
    stripUnknown: false,
    convert: true,
  });
  if (error) {
    return res.status(400).json({ success: false, message: error.details[0].message });
  }
  // Every table row must have one cell per column.
  const table = value.content.details?.table;
  if (table && table.rows.some((row) => row.length !== table.columns.length)) {
    return res.status(400).json({ success: false, message: "Each table row needs one cell per column." });
  }
  req.body = value;
  next();
};
