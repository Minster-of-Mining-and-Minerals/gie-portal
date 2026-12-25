"use strict";

const { Model } = require("sequelize");

/** One report (/products/reports/:slug). */
module.exports = (sequelize, DataTypes) => {
  class Report extends Model {
    static associate(models) {
      Report.belongsTo(models.ReportType, { foreignKey: "type_id", as: "type" });
      Report.belongsTo(models.User, { foreignKey: "updated_by", as: "editor" });
    }
  }

  Report.init(
    {
      report_id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      slug: { type: DataTypes.STRING(160), allowNull: false, unique: true },
      title: { type: DataTypes.STRING(400), allowNull: false },
      title_am: { type: DataTypes.STRING(400), allowNull: true },
      type_id: { type: DataTypes.UUID, allowNull: true },
      area: { type: DataTypes.STRING(200), allowNull: true },
      area_am: { type: DataTypes.STRING(200), allowNull: true },
      region: { type: DataTypes.STRING(80), allowNull: true },
      year: { type: DataTypes.INTEGER, allowNull: true },
      report_number: { type: DataTypes.STRING(60), allowNull: true },
      authors: { type: DataTypes.STRING(500), allowNull: true },
      pages: { type: DataTypes.INTEGER, allowNull: true },
      abstract: { type: DataTypes.TEXT, allowNull: true },
      abstract_am: { type: DataTypes.TEXT, allowNull: true },
      /** Chapter list, one heading per line. */
      contents: { type: DataTypes.TEXT, allowNull: true },
      /** "open_access" (read and download) or "online_only" (read only). */
      access_mode: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "open_access" },
      cover_attachment_id: { type: DataTypes.UUID, allowNull: true },
      cover_path: { type: DataTypes.STRING(400), allowNull: true },
      pdf_file: { type: DataTypes.STRING(120), allowNull: true },
      pdf_name: { type: DataTypes.STRING(255), allowNull: true },
      pdf_size: { type: DataTypes.BIGINT, allowNull: true },
      is_published: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      published_at: { type: DataTypes.DATE, allowNull: true },
      views_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      downloads_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      updated_by: { type: DataTypes.UUID, allowNull: true },
      created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
      sequelize,
      modelName: "Report",
      tableName: "reports",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    },
  );

  return Report;
};
