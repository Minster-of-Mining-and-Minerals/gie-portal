"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class AuditLog extends Model {
    static associate(models) {
      AuditLog.belongsTo(models.User, {
        foreignKey: "user_id",
        as: "user",
      });
    }
  }

  AuditLog.init(
    {
      audit_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      user_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      action: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      model_name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      record_id: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      old_values: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
      new_values: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
      /** The item's name when it was logged, e.g. a page title or a user's name. */
      record_label: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      /** One readable line, e.g. Updated service page “Drilling”: title, content. */
      summary: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      /** success, failed (e.g. a wrong password) or denied (no permission). */
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "success",
      },
      ip_address: {
        type: DataTypes.STRING(64),
        allowNull: true,
      },
      user_agent: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      method: {
        type: DataTypes.STRING(10),
        allowNull: true,
      },
      path: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      sequelize,
      modelName: "AuditLog",
      tableName: "audit_logs",
      timestamps: false,
      underscored: true,
    }
  );

  return AuditLog;
};
