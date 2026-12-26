/**
 * Removes audit entries older than AUDIT_RETENTION_DAYS (default 730, two years), every night
 * at 03:00 and once at start-up. Writes one entry saying how many were removed.
 */
const cron = require("node-cron");
const { Op } = require("sequelize");

const DEFAULT_DAYS = 730;

const retentionDays = () => {
  const n = parseInt(process.env.AUDIT_RETENTION_DAYS, 10);
  return Number.isFinite(n) && n >= 30 ? n : DEFAULT_DAYS;
};

async function removeOldAuditEntries() {
  const db = require("../models");
  const { writeAudit } = require("./audit");
  const days = retentionDays();
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  try {
    const removed = await db.AuditLog.destroy({ where: { created_at: { [Op.lt]: cutoff } }, audit: false });
    if (removed > 0) {
      await writeAudit({
        user_id: null,
        action: "RETENTION_CLEANUP",
        model_name: "AuditLog",
        record_id: `${removed} rows`,
        summary: `Removed ${removed} audit entries older than ${days} days`,
        ip_address: null,
        user_agent: null,
        method: null,
        path: null,
      });
    }
  } catch (error) {
    console.error("Audit retention clean-up failed:", error.message);
  }
}

function startAuditRetention() {
  removeOldAuditEntries();
  cron.schedule("0 3 * * *", removeOldAuditEntries);
}

module.exports = { startAuditRetention, removeOldAuditEntries, retentionDays };
