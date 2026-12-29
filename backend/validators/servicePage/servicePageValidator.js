"use strict";

const Joi = require("joi");
const headerImage = require("../headerImage");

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

/* ---------------- Geological Research pages (section 'research') ----------------
 * Mirrors ResearchDetails in frontend/src/lib/gie-sections.ts. Every block except introTitle is optional. */
const RESEARCH_ICONS = [
  "gem", "factory", "leaf", "building", "zap", "map", "flask", "wave", "drill", "file", "flame", "alert", "mountain",
  "gravity", "plane", "database", "pin", "chart", "search", "brick", "trend",
];
const rIcon = Joi.string().valid(...RESEARCH_ICONS).required();
const color = Joi.string().trim().pattern(/^#[0-9A-Fa-f]{6}$/).messages({ "string.pattern.base": "Colours are written like #E4B453." });
const office = Joi.object({ name: reqStr(160), with: Joi.array().max(8).items(reqStr(160)).required() });
const labelValues = Joi.object({
  title: reqStr(120),
  items: Joi.array().min(1).max(12).items(Joi.object({ label: reqStr(80), value: reqStr(200) })).required(),
});
const sizedImage = image.keys({ width: Joi.number().integer().min(1).max(10000).required(), height: Joi.number().integer().min(1).max(10000).required() });
const titled = (item, max = 12) => Joi.object({ title: reqStr(120), intro: str(600).allow(""), items: Joi.array().min(1).max(max).items(item).required() });
const sitePath = Joi.string()
  .trim()
  .max(200)
  .pattern(/^\/(?!\/)[a-z0-9\-/]*$/)
  .required()
  .messages({ "string.pattern.base": "Links must be a page on this site, e.g. /services/drilling." });

const research = Joi.object({
  introTitle: reqStr(120),
  office,
  glance: labelValues,
  stages: titled(Joi.object({ title: reqStr(120), scale: reqStr(60), text: reqStr(400) }), 6).keys({ office }),
  mapFeature: Joi.object({ image: sizedImage.required(), caption: reqStr(300), office, facts: labelValues }),
  groups: titled(Joi.object({ title: reqStr(120), text: reqStr(400), icon: rIcon, color: color.required() })),
  methods: titled(Joi.object({ title: reqStr(120), text: reqStr(400), icon: rIcon, note: str(160).allow("") })).keys({ cards: Joi.boolean() }),
  sheets: Joi.object({
    title: reqStr(120),
    intro: reqStr(600),
    note: reqStr(400),
    playLabel: reqStr(60),
    columns: Joi.number().integer().min(1).max(20).required(),
    rows: Joi.number().integer().min(1).max(30).required(),
    statuses: Joi.array()
      .min(1)
      .max(8)
      .items(Joi.object({ key: Joi.string().trim().pattern(/^[a-z0-9]{1,8}$/).required(), label: reqStr(80), color: color.required(), animate: Joi.number().min(0).max(10).allow(null).required() }))
      .required(),
    items: Joi.array()
      .min(1)
      .max(400)
      .items(Joi.object({ row: Joi.number().integer().min(0).max(29).required(), col: Joi.number().integer().min(0).max(19).required(), name: reqStr(60), status: Joi.string().trim().max(8).required() }))
      .required(),
  }),
  hazards: Joi.object({ title: reqStr(120), items: Joi.array().min(1).max(8).items(Joi.object({ title: reqStr(120), text: reqStr(400), icon: rIcon })).required() }),
  tests: Joi.array().max(4).items(Joi.object({ title: reqStr(120), text: str(300).allow(""), icon: rIcon, items: Joi.array().min(1).max(16).items(reqStr(80)).required() })),
  timeline: Joi.object({
    title: reqStr(120),
    intro: str(600).allow(""),
    note: str(400).allow(""),
    categories: Joi.array().min(1).max(8).items(Joi.object({ name: reqStr(40), color: color.required() })).required(),
    items: Joi.array().min(1).max(60).items(Joi.object({ name: reqStr(80), year: Joi.number().integer().min(1800).max(2200).required(), category: reqStr(40) })).required(),
  }),
  process: titled(Joi.object({ title: reqStr(120), text: reqStr(400), icon: rIcon }), 8),
  coverage: Joi.object({
    title: reqStr(120),
    intro: str(600).allow(""),
    image: sizedImage.required(),
    caption: reqStr(300),
    items: Joi.array().min(1).max(30).items(Joi.object({ n: Joi.number().integer().min(1).max(99).required(), title: reqStr(160), region: str(80).allow(""), color: color.required() })).required(),
  }),
  lab: Joi.object({
    samplesTitle: reqStr(120),
    samples: Joi.array().min(1).max(20).items(reqStr(60)).required(),
    methodsTitle: reqStr(120),
    methods: Joi.array().min(1).max(12).items(Joi.object({ code: reqStr(20), name: reqStr(120) })).required(),
  }),
  links: Joi.object({
    title: reqStr(120),
    items: Joi.array().min(1).max(8).items(Joi.object({ title: reqStr(120), text: str(200).allow(""), href: sitePath, icon: rIcon })).required(),
  }),
});

const updateServicePageSchema = Joi.object({
  title: bilingual.required(),
  summary: bilingualLong.required(),
  content: Joi.object({
    headerImage: headerImage.optional(),
    intro: Joi.array().min(1).max(10).items(reqStr(2000)).required(),
    highlightsTitle: reqStr(120),
    highlights: Joi.array()
      .max(12)
      .items(Joi.object({ title: reqStr(120), text: str(400).allow("") }))
      .required(),
    details: details.optional(),
    research: research.optional(),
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
  // Research pages carry `research`, service pages carry `details`.
  const isResearch = req.params.section === "research";
  if (isResearch && !value.content.research) {
    return res.status(400).json({ success: false, message: "A research page needs its research content." });
  }
  if (!isResearch && value.content.research) {
    return res.status(400).json({ success: false, message: "Only research pages have research content." });
  }
  const r = value.content.research;
  if (r?.timeline) {
    const names = new Set(r.timeline.categories.map((c) => c.name));
    if (r.timeline.items.some((i) => !names.has(i.category))) {
      return res.status(400).json({ success: false, message: "Each timeline event needs one of the timeline's categories." });
    }
  }
  if (r?.sheets) {
    const keys = new Set(r.sheets.statuses.map((x) => x.key));
    const { rows, columns, items } = r.sheets;
    if (items.some((i) => !keys.has(i.status))) {
      return res.status(400).json({ success: false, message: "Each map sheet needs one of the listed statuses." });
    }
    if (items.some((i) => i.row >= rows || i.col >= columns)) {
      return res.status(400).json({ success: false, message: "A map sheet is outside the grid. Check its row and column." });
    }
    const cells = new Set(items.map((i) => `${i.row}-${i.col}`));
    if (cells.size !== items.length) {
      return res.status(400).json({ success: false, message: "Two map sheets share the same row and column." });
    }
  }

  // Every table row must have one cell per column.
  const table = value.content.details?.table;
  if (table && table.rows.some((row) => row.length !== table.columns.length)) {
    return res.status(400).json({ success: false, message: "Each table row needs one cell per column." });
  }
  req.body = value;
  next();
};
