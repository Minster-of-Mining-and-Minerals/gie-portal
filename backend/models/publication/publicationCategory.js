"use strict";

const { Model } = require("sequelize");

/** A publication series, e.g. Bulletins or Memoirs. */
module.exports = (sequelize, DataTypes) => {
  class PublicationCategory extends Model {
    static associate(models) {
      PublicationCategory.hasMany(models.Publication, { foreignKey: "category_id", as: "publications" });
    }
  }

  PublicationCategory.init(
    {
      category_id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      slug: { type: DataTypes.STRING(80), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(120), allowNull: false },
      name_am: { type: DataTypes.STRING(120), allowNull: true },
      sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
      sequelize,
      modelName: "PublicationCategory",
      tableName: "publication_categories",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    },
  );

  return PublicationCategory;
};
