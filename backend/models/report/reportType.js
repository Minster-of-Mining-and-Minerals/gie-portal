"use strict";

const { Model } = require("sequelize");

/** A report type, shown in the type rail on the reports page. */
module.exports = (sequelize, DataTypes) => {
  class ReportType extends Model {
    static associate(models) {
      ReportType.hasMany(models.Report, { foreignKey: "type_id", as: "reports" });
    }
  }

  ReportType.init(
    {
      type_id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      slug: { type: DataTypes.STRING(80), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(120), allowNull: false },
      name_am: { type: DataTypes.STRING(120), allowNull: true },
      description: { type: DataTypes.STRING(400), allowNull: true },
      description_am: { type: DataTypes.STRING(400), allowNull: true },
      /** Tag colour: gold, indigo, earth, dark or slate. */
      color: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "gold" },
      sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
      sequelize,
      modelName: "ReportType",
      tableName: "report_types",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    },
  );

  return ReportType;
};
