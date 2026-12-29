/**
 * Audit log: who changed what, when, from where.
 *
 * - requestContext: an early middleware that remembers the request's IP, browser, method and
 *   path for the whole request (AsyncLocalStorage). authenticateToken adds the signed-in user.
 * - registerAuditHooks(db): records every create, update and delete made through Sequelize,
 *   including bulk Model.update / Model.destroy / Model.bulkCreate calls.
 * - writeAudit(): records other events (sign-in, sign-out, password changes, refused access).
 *
 * Secrets (password hashes, reset codes, tokens) are never stored: a changed secret shows as
 * "[hidden]". Pass `{ audit: false }` in a query's options to skip logging it, when the caller
 * writes a clearer event itself (e.g. a password change).
 */
const auditContext = require("./auditContext");

const HIDDEN = "[hidden]";
const SECRET_FIELDS = new Set([
  "password",
  "reset_password_otp",
  "refresh_token",
  "token",
  "access_token",
  "otp",
  "secret",
]);
/** Bookkeeping fields that never make a change worth logging on their own. */
const IGNORED_FIELDS = new Set(["updated_at", "updatedAt", "last_login_at"]);
/** Visitor activity, not changes to the website. */
const SKIP_MODELS = new Set(["AuditLog", "NewsRead", "NewsReaction"]);
/** Most rows logged one by one for one bulk change; past it, one summary entry. */
const BULK_LIMIT = 50;

/* ------------------------------------------------------------------ */
/* Request context                                                      */
/* ------------------------------------------------------------------ */

const cleanIp = (ip) => (ip ? String(ip).replace(/^::ffff:/, "").slice(0, 64) : null);

function requestContext(req, res, next) {
  const store = new Map();
  store.set("ip", cleanIp(req.ip));
  store.set("userAgent", String(req.headers["user-agent"] || "").slice(0, 500) || null);
  store.set("method", req.method);
  store.set("path", String(req.originalUrl || req.url || "").split("?")[0].slice(0, 500));
  req.auditStore = store;
  auditContext.run(store, () => next());
}

/**
 * Re-enters the request's context. File uploads (multer) finish in a callback that has lost
 * it, so put this right after an upload middleware.
 */
function rebindAuditContext(req, res, next) {
  if (!req.auditStore) return next();
  auditContext.run(req.auditStore, () => next());
}

const fromStore = () => {
  const store = auditContext.getStore();
  const get = (k) => (store && store.has(k) ? store.get(k) : null);
  return {
    user_id: get("userId"),
    ip_address: get("ip"),
    user_agent: get("userAgent"),
    method: get("method"),
    path: get("path"),
  };
};

/* ------------------------------------------------------------------ */
/* Values, names and summaries                                          */
/* ------------------------------------------------------------------ */

/** Plain JSON copy with secrets hidden, at any depth. */
function redact(value) {
  if (value == null) return value;
  if (Array.isArray(value)) return value.map(redact);
  if (value instanceof Date) return value.toISOString();
  if (Buffer.isBuffer(value)) return `[${value.length} bytes]`;
  if (typeof value === "object") {
    if (typeof value.get === "function" && value.dataValues) return redact(value.get({ plain: true }));
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (SECRET_FIELDS.has(k)) out[k] = v == null ? v : HIDDEN;
      else out[k] = redact(v);
    }
    return out;
  }
  if (typeof value === "function") return undefined;
  return value;
}

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** Only the fields that changed, before and after. Null when nothing worth logging changed. */
function diff(before, after) {
  const oldValues = {};
  const newValues = {};
  for (const key of Object.keys(after)) {
    if (IGNORED_FIELDS.has(key)) continue;
    if (!(key in before) && after[key] === undefined) continue;
    if (same(before[key], after[key])) continue;
    oldValues[key] = SECRET_FIELDS.has(key) ? (before[key] == null ? null : HIDDEN) : redact(before[key]);
    newValues[key] = SECRET_FIELDS.has(key) ? (after[key] == null ? null : HIDDEN) : redact(after[key]);
  }
  return Object.keys(newValues).length ? { oldValues, newValues } : null;
}

const text = (v) => {
  if (v == null) return "";
  if (typeof v === "object") return String(v.en || v.am || "").trim();
  return String(v).trim();
};

const LABEL_FIELDS = ["title", "name", "full_name", "label", "heading", "email", "slug", "file_name"];

/** Readable names for item types; others are derived from the model name. */
const MODEL_NAMES = {
  ServicePage: "service page",
  PageHeader: "page header",
  GeoMap: "geological map",
  UserRoles: "user role",
  RolePermission: "role permission",
  NewsTag: "news tag",
  NewsAttachment: "news image",
  FooterSection: "footer section",
  SocialMedia: "social media link",
  RegionalOffice: "regional office",
  FederalOffice: "federal office",
  Attachment: "file",
  User: "user account",
};
const words = (name) => name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
const modelNoun = (model, data = {}) => {
  if (model === "ServicePage" && data.section === "research") return "research page";
  return MODEL_NAMES[model] || words(model);
};
const fieldName = (k) => (SECRET_FIELDS.has(k) && k === "password" ? "password" : k.replace(/_id$/, "").replace(/_/g, " "));

/** A name for the record: its title or name, or for link tables the two things they link. */
async function labelFor(db, model, data, transaction) {
  if (!data) return null;
  try {
    if (model === "RolePermission" && db.Role && db.Permission) {
      const [role, perm] = await Promise.all([
        data.role_id ? db.Role.findByPk(data.role_id, { attributes: ["name"], transaction }) : null,
        data.permission_id ? db.Permission.findByPk(data.permission_id, { attributes: ["resource", "action"], transaction }) : null,
      ]);
      return `${role?.name || "role"} → ${perm ? `${perm.resource}:${perm.action}` : "permission"}`;
    }
    if (model === "UserRoles" && db.User && db.Role) {
      const [user, role] = await Promise.all([
        data.user_id ? db.User.findByPk(data.user_id, { attributes: ["full_name"], transaction }) : null,
        data.role_id ? db.Role.findByPk(data.role_id, { attributes: ["name"], transaction }) : null,
      ]);
      return `${user?.full_name || "user"} → ${role?.name || "role"}`;
    }
    if (model === "NewsTag" && db.Tag && data.tag_id) {
      const tag = await db.Tag.findByPk(data.tag_id, { transaction });
      return tag ? text(tag.name || tag.title) : null;
    }
  } catch {
    /* fall through to the plain fields */
  }
  for (const f of LABEL_FIELDS) {
    const t = text(data[f]);
    if (t) return t.slice(0, 255);
  }
  return null;
}

const VERBS = { CREATE: "Added", UPDATE: "Updated", DELETE: "Deleted" };

function summarize(action, model, label, data, changedKeys) {
  const noun = modelNoun(model, data);
  let s = `${VERBS[action] || action} ${noun}${label ? ` “${label}”` : ""}`;
  if (action === "UPDATE" && changedKeys?.length) {
    const names = changedKeys.map(fieldName);
    s += `: ${names.slice(0, 6).join(", ")}${names.length > 6 ? ` and ${names.length - 6} more` : ""}`;
  }
  return s.slice(0, 1000);
}

const pkOf = (Model, data) => {
  const pk = Model?.primaryKeyAttributes?.[0];
  const v = pk ? data?.[pk] : data?.id;
  return v != null ? String(v) : "-";
};

/* ------------------------------------------------------------------ */
/* Writing entries                                                      */
/* ------------------------------------------------------------------ */

let dbRef = null;

/**
 * Records one event. Fills in the user, IP, browser and path from the request when not given.
 * Never throws: a failed audit write must not break the action itself.
 */
async function writeAudit(entry, options = {}) {
  if (!dbRef?.AuditLog) return;
  const ctx = fromStore();
  try {
    await dbRef.AuditLog.create(
      {
        status: "success",
        record_id: "-",
        ...ctx,
        ...Object.fromEntries(Object.entries(entry).filter(([, v]) => v !== undefined)),
        user_id: entry.user_id !== undefined ? entry.user_id : ctx.user_id,
      },
      { transaction: options.transaction, audit: false }
    );
  } catch (error) {
    console.error(`Failed to write audit entry [${entry.action}]:`, error.message);
  }
}

const skip = (model, options) => !model || SKIP_MODELS.has(model) || options?.audit === false;

async function logRow(action, Model, before, after, options) {
  const model = Model.name;
  let oldValues = null;
  let newValues = null;
  let changedKeys = null;
  if (action === "UPDATE") {
    const d = diff(before, after);
    if (!d) return;
    ({ oldValues, newValues } = d);
    changedKeys = Object.keys(newValues);
  } else if (action === "CREATE") {
    newValues = redact(after);
  } else {
    oldValues = redact(before);
  }
  const data = after || before;
  const label = await labelFor(dbRef, model, data, options.transaction);
  await writeAudit(
    {
      action,
      model_name: model,
      record_id: pkOf(Model, data),
      record_label: label,
      summary: summarize(action, model, label, data, changedKeys),
      old_values: oldValues,
      new_values: newValues,
    },
    options
  );
}

async function logBulkSummary(action, Model, count, options) {
  await writeAudit(
    {
      action,
      model_name: Model.name,
      record_id: `${count} rows`,
      summary: `${VERBS[action]} ${count} ${modelNoun(Model.name)} rows`,
    },
    options
  );
}

const plain = (inst) => (inst && typeof inst.get === "function" ? inst.get({ plain: true }) : inst);

function registerAuditHooks(db) {
  dbRef = db;
  const { sequelize } = db;

  // One row at a time (instance.save / update / destroy, Model.create).
  sequelize.addHook("afterCreate", async (inst, options) => {
    if (skip(inst.constructor.name, options)) return;
    await logRow("CREATE", inst.constructor, null, plain(inst), options);
  });
  sequelize.addHook("afterUpdate", async (inst, options) => {
    if (skip(inst.constructor.name, options)) return;
    await logRow("UPDATE", inst.constructor, { ...(inst._previousDataValues || {}) }, plain(inst), options);
  });
  sequelize.addHook("afterDestroy", async (inst, options) => {
    if (skip(inst.constructor.name, options)) return;
    await logRow("DELETE", inst.constructor, plain(inst), null, options);
  });

  // Bulk changes: read the rows first, so each change can be shown with its item.
  const readRows = async (options) => {
    const Model = options.model;
    if (skip(Model?.name, options) || options.individualHooks) return;
    try {
      options.__auditRows = await Model.findAll({
        where: options.where,
        transaction: options.transaction,
        limit: BULK_LIMIT + 1,
        raw: true,
        paranoid: false,
      });
    } catch {
      options.__auditRows = null;
    }
  };
  sequelize.addHook("beforeBulkUpdate", readRows);
  sequelize.addHook("beforeBulkDestroy", readRows);

  sequelize.addHook("afterBulkUpdate", async (options) => {
    const Model = options.model;
    const rows = options.__auditRows;
    if (skip(Model?.name, options) || options.individualHooks || !rows) return;
    if (rows.length > BULK_LIMIT) return logBulkSummary("UPDATE", Model, `${BULK_LIMIT}+`, options);
    const changes = redact(options.attributes || {});
    for (const row of rows) await logRow("UPDATE", Model, row, { ...row, ...changes }, options);
  });
  sequelize.addHook("afterBulkDestroy", async (options) => {
    const Model = options.model;
    const rows = options.__auditRows;
    if (skip(Model?.name, options) || options.individualHooks || !rows) return;
    if (rows.length > BULK_LIMIT) return logBulkSummary("DELETE", Model, `${BULK_LIMIT}+`, options);
    for (const row of rows) await logRow("DELETE", Model, row, null, options);
  });
  sequelize.addHook("afterBulkCreate", async (instances, options) => {
    const Model = options.model || instances?.[0]?.constructor;
    if (skip(Model?.name, options) || options.individualHooks || !instances?.length) return;
    if (instances.length > BULK_LIMIT) return logBulkSummary("CREATE", Model, instances.length, options);
    for (const inst of instances) await logRow("CREATE", Model, null, plain(inst), options);
  });
}

module.exports = {
  requestContext,
  rebindAuditContext,
  registerAuditHooks,
  writeAudit,
  redact,
  diff,
  cleanIp,
};
