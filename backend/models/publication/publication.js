"use strict";

const { Model } = require("sequelize");

/** One title in the publications library (/products/publications). */
module.exports = (sequelize, DataTypes) => {
  class Publication extends Model {
    static associate(models) {
      Publication.belongsTo(models.PublicationCategory, { foreignKey: "category_id", as: "category" });
      Publication.belongsTo(models.User, { foreignKey: "updated_by", as: "editor" });
    }
  }

  Publication.init(
    {
      publication_id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      slug: { type: DataTypes.STRING(160), allowNull: false, unique: true },
      title: { type: DataTypes.STRING(300), allowNull: false },
      title_am: { type: DataTypes.STRING(300), allowNull: true },
      summary: { type: DataTypes.TEXT, allowNull: true },
      summary_am: { type: DataTypes.TEXT, allowNull: true },
      category_id: { type: DataTypes.UUID, allowNull: true },
      year: { type: DataTypes.INTEGER, allowNull: true },
      page_count: { type: DataTypes.INTEGER, allowNull: true },
      /** "en", "am" or "en/am" */
      language: { type: DataTypes.STRING(10), allowNull: false, defaultValue: "en" },
      authors: { type: DataTypes.STRING(300), allowNull: true },
      reference_number: { type: DataTypes.STRING(80), allowNull: true },
      /** "open_access" (read online and download) or "online_only" (read online only) */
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
      modelName: "Publication",
      tableName: "publications",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    },
  );

  return Publication;
};
