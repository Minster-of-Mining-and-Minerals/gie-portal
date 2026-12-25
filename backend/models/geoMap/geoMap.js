"use strict";

const { Model } = require("sequelize");

/** One map or map series in the catalogue (/products/geological-maps). */
module.exports = (sequelize, DataTypes) => {
  class GeoMap extends Model {
    static associate(models) {
      GeoMap.belongsTo(models.MapType, { foreignKey: "type_id", as: "type" });
      GeoMap.belongsTo(models.User, { foreignKey: "updated_by", as: "editor" });
    }
  }

  GeoMap.init(
    {
      map_id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      slug: { type: DataTypes.STRING(160), allowNull: false, unique: true },
      title: { type: DataTypes.STRING(300), allowNull: false },
      title_am: { type: DataTypes.STRING(300), allowNull: true },
      type_id: { type: DataTypes.UUID, allowNull: true },
      scale: { type: DataTypes.STRING(80), allowNull: true },
      coverage: { type: DataTypes.STRING(200), allowNull: true },
      coverage_am: { type: DataTypes.STRING(200), allowNull: true },
      /** Free text, e.g. "2nd edition 1996 (1st edition 1973)". */
      edition: { type: DataTypes.STRING(200), allowNull: true },
      /** "open_access" (view and download) or "online_only" (view only). Without a PDF the page shows "How to request". */
      access_mode: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "open_access" },
      thumb_attachment_id: { type: DataTypes.UUID, allowNull: true },
      thumb_path: { type: DataTypes.STRING(400), allowNull: true },
      pdf_file: { type: DataTypes.STRING(120), allowNull: true },
      pdf_name: { type: DataTypes.STRING(255), allowNull: true },
      pdf_size: { type: DataTypes.BIGINT, allowNull: true },
      is_sheet_index: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      is_published: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      published_at: { type: DataTypes.DATE, allowNull: true },
      sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      views_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      downloads_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      updated_by: { type: DataTypes.UUID, allowNull: true },
      created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
      sequelize,
      modelName: "GeoMap",
      tableName: "geo_maps",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    },
  );

  return GeoMap;
};
