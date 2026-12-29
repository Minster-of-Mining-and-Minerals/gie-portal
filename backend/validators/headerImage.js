"use strict";

const Joi = require("joi");

/* The photo shown through a page title: always an uploaded image. Decorative, so it has no alt text. */
module.exports = Joi.object({
  src: Joi.string()
    .trim()
    .max(400)
    .pattern(/^uploads\/[A-Za-z0-9._\-/]+$/)
    .required()
    .messages({ "string.pattern.base": "The header image must be an uploaded file." }),
  attachment_id: Joi.string().guid().required(),
});
