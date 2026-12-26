const db = require("../../models");
const { retentionDays } = require("../../utils/auditRetention");
const { writeAudit } = require("../../utils/audit");

const { Op } = db.Sequelize;

const USER = { model: db.User, as: "user", attributes: ["user_id", "full_name", "email"] };
/** The list leaves out the before/after values; the detail endpoint returns them. */
const LIST_ATTRIBUTES = { exclude: ["old_values", "new_values"] };
const MAX_EXPORT = 10000;

const list = (v) =>
  String(v || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

const day = (v, endOfDay) => {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(String(v))) return null;
  const d = new Date(`${v}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  if (endOfDay) d.setDate(d.getDate() + 1);
  return d;
};

/** Filters shared by the list and the export. */
function buildWhere(q) {
  const where = {};
  const actions = list(q.action);
  if (actions.length) where.action = { [Op.in]: actions };
  const models = list(q.model);
  if (models.length) where.model_name = { [Op.in]: models };
  const statuses = list(q.status);
  if (statuses.length) where.status = { [Op.in]: statuses };
  if (q.user_id === "none") where.user_id = null;
  else if (q.user_id) where.user_id = q.user_id;
  const from = day(q.from);
  const to = day(q.to, true);
  if (from || to) where.created_at = { ...(from && { [Op.gte]: from }), ...(to && { [Op.lt]: to }) };
  const search = String(q.search || "").trim().slice(0, 100);
  if (search) {
    const like = { [Op.iLike]: `%${search.replace(/[\\%_]/g, "\\$&")}%` };
    where[Op.or] = [
      { record_label: like },
      { summary: like },
      { model_name: like },
      { record_id: like },
      { ip_address: like },
      { "$user.full_name$": like },
      { "$user.email$": like },
    ];
  }
  return where;
}

exports.getAuditLogs = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const { rows, count } = await db.AuditLog.findAndCountAll({
      where: buildWhere(req.query),
      attributes: LIST_ATTRIBUTES,
      include: [USER],
      order: [["created_at", "DESC"]],
      limit,
      offset: (page - 1) * limit,
      subQuery: false,
    });
    res.status(200).json({ success: true, totalCount: count, data: rows });
  } catch (error) {
    console.error("Failed to fetch audit logs:", error);
    res.status(500).json({ success: false, message: "Could not load the audit log." });
  }
};

exports.getAuditLog = async (req, res) => {
  try {
    const log = await db.AuditLog.findByPk(req.params.id, { include: [USER] });
    if (!log) return res.status(404).json({ success: false, message: "Audit entry not found." });
    res.status(200).json({ success: true, data: log });
  } catch (error) {
    console.error("Failed to fetch audit entry:", error);
    res.status(500).json({ success: false, message: "Could not load the audit entry." });
  }
};

/** Figures for the cards above the list. */
exports.getAuditSummary = async (req, res) => {
  try {
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
    const CHANGES = ["CREATE", "UPDATE", "DELETE"];

    const [changesToday, failedSignIns, denied, active] = await Promise.all([
      db.AuditLog.count({ where: { created_at: { [Op.gte]: startOfToday }, action: { [Op.in]: CHANGES } } }),
      db.AuditLog.count({ where: { created_at: { [Op.gte]: weekAgo }, action: "LOGIN_FAILED" } }),
      db.AuditLog.count({ where: { created_at: { [Op.gte]: weekAgo }, status: "denied" } }),
      db.AuditLog.findAll({
        attributes: ["user_id", [db.sequelize.fn("COUNT", db.sequelize.col("AuditLog.audit_id")), "count"]],
        where: { created_at: { [Op.gte]: monthAgo }, action: { [Op.in]: CHANGES }, user_id: { [Op.ne]: null } },
        include: [{ ...USER, attributes: ["full_name", "email"] }],
        group: ["AuditLog.user_id", "user.user_id"],
        order: [[db.sequelize.literal("count"), "DESC"]],
        limit: 3,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        changesToday,
        failedSignInsWeek: failedSignIns,
        deniedWeek: denied,
        mostActive: active.map((r) => ({
          user_id: r.user_id,
          full_name: r.user?.full_name || r.user?.email || "Unknown",
          count: Number(r.get("count")),
        })),
        retentionDays: retentionDays(),
      },
    });
  } catch (error) {
    console.error("Failed to summarise audit logs:", error);
    res.status(500).json({ success: false, message: "Could not load the audit summary." });
  }
};

/** Values for the filter menus: the item types, actions and people that appear in the log. */
exports.getAuditFilterOptions = async (req, res) => {
  try {
    const distinct = async (col) =>
      (await db.AuditLog.findAll({ attributes: [[db.sequelize.fn("DISTINCT", db.sequelize.col(col)), col]], raw: true }))
        .map((r) => r[col])
        .filter(Boolean)
        .sort();
    const [models, actions, userIds] = await Promise.all([distinct("model_name"), distinct("action"), distinct("user_id")]);
    const users = userIds.length
      ? await db.User.findAll({ where: { user_id: userIds }, attributes: ["user_id", "full_name", "email"], order: [["full_name", "ASC"]] })
      : [];
    res.status(200).json({ success: true, data: { models, actions, users } });
  } catch (error) {
    console.error("Failed to load audit filter options:", error);
    res.status(500).json({ success: false, message: "Could not load the filters." });
  }
};

const csvCell = (v) => {
  if (v == null) return "";
  let s = v instanceof Date ? v.toISOString() : String(v);
  // Stop spreadsheet apps from running a cell as a formula.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** The filtered list as a CSV file (up to 10,000 entries, newest first). */
exports.exportAuditLogs = async (req, res) => {
  try {
    const rows = await db.AuditLog.findAll({
      where: buildWhere(req.query),
      attributes: LIST_ATTRIBUTES,
      include: [USER],
      order: [["created_at", "DESC"]],
      limit: MAX_EXPORT,
      subQuery: false,
    });
    const header = ["Date (UTC)", "Person", "Email", "Action", "Result", "Item type", "Item", "Summary", "IP address", "Browser", "Request"];
    const lines = [header.join(",")];
    for (const r of rows) {
      lines.push(
        [
          r.created_at,
          r.user?.full_name || (r.user_id ? "Deleted user" : "System or visitor"),
          r.user?.email,
          r.action,
          r.status,
          r.model_name,
          r.record_label || r.record_id,
          r.summary,
          r.ip_address,
          r.user_agent,
          r.method && r.path ? `${r.method} ${r.path}` : "",
        ]
          .map(csvCell)
          .join(",")
      );
    }
    await writeAudit({ action: "EXPORT", model_name: "AuditLog", summary: `Downloaded ${rows.length} audit entries as a CSV file` });
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="audit-log-${stamp}.csv"`);
    res.status(200).send(`\uFEFF${lines.join("\r\n")}`);
  } catch (error) {
    console.error("Failed to export audit logs:", error);
    res.status(500).json({ success: false, message: "Could not export the audit log." });
  }
};
