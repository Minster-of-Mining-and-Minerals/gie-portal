const express = require("express");
const router = express.Router();
const auditLogController = require("../../controllers/system/auditLogController");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

// Read-only: entries can't be edited or deleted from the admin. Old entries are removed
// automatically after the retention period (utils/auditRetention.js).
const canRead = [authenticateToken, checkPermission("audit_logs", "read")];

router.get("/", ...canRead, auditLogController.getAuditLogs);
router.get("/summary", ...canRead, auditLogController.getAuditSummary);
router.get("/filters", ...canRead, auditLogController.getAuditFilterOptions);
router.get("/export", ...canRead, auditLogController.exportAuditLogs);
router.get("/:id", ...canRead, auditLogController.getAuditLog);

module.exports = router;
