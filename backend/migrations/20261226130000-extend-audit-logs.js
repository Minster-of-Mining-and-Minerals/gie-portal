"use strict";

/**
 * Audit log, more detail: the item's name, a readable summary, the result, and where the
 * change came from (IP, browser, method, path). Also hides secrets that older entries stored:
 * any password, reset code or token in old_values / new_values becomes "[hidden]".
 */
const {
  addColumnIfNotExists,
  removeColumnIfExists,
  addIndexIfNotExists,
  dropIndexIfExists,
} = require("./lib/migration-utils");

const SECRETS = ["password", "reset_password_otp", "refresh_token", "token", "access_token", "otp", "secret"];

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const add = (name, attrs) => addColumnIfNotExists(queryInterface, "audit_logs", name, attrs);
    await add("record_label", { type: Sequelize.STRING(255), allowNull: true });
    await add("summary", { type: Sequelize.TEXT, allowNull: true });
    await add("status", { type: Sequelize.STRING(20), allowNull: false, defaultValue: "success" });
    await add("ip_address", { type: Sequelize.STRING(64), allowNull: true });
    await add("user_agent", { type: Sequelize.STRING(500), allowNull: true });
    await add("method", { type: Sequelize.STRING(10), allowNull: true });
    await add("path", { type: Sequelize.STRING(500), allowNull: true });

    await addIndexIfNotExists(queryInterface, "audit_logs", ["created_at"], { name: "audit_logs_created_at_idx" });
    await addIndexIfNotExists(queryInterface, "audit_logs", ["user_id"], { name: "audit_logs_user_id_idx" });
    await addIndexIfNotExists(queryInterface, "audit_logs", ["action"], { name: "audit_logs_action_idx" });
    await addIndexIfNotExists(queryInterface, "audit_logs", ["model_name"], { name: "audit_logs_model_name_idx" });

    // Hide secrets in existing entries (only the secret keys change; nothing else is touched).
    for (const col of ["old_values", "new_values"]) {
      for (const key of SECRETS) {
        await queryInterface.sequelize.query(
          `UPDATE audit_logs SET ${col} = jsonb_set(${col}, ARRAY[:key], '"[hidden]"'::jsonb)
           WHERE ${col} ? :key AND ${col} -> :key <> 'null'::jsonb AND ${col} -> :key <> '"[hidden]"'::jsonb`,
          { replacements: { key } }
        );
      }
    }
  },

  down: async (queryInterface) => {
    for (const name of ["audit_logs_created_at_idx", "audit_logs_user_id_idx", "audit_logs_action_idx", "audit_logs_model_name_idx"]) {
      await dropIndexIfExists(queryInterface, "audit_logs", name);
    }
    for (const col of ["record_label", "summary", "status", "ip_address", "user_agent", "method", "path"]) {
      await removeColumnIfExists(queryInterface, "audit_logs", col);
    }
    // Hidden secrets are not restored.
  },
};
