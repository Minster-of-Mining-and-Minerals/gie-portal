"use strict";

const { Model } = require("sequelize");

/** Admin-edited title, summary and title photo shown in the header of one public page (About, Products, News, Contact). */
module.exports = (sequelize, DataTypes) => {
  class PageHeader extends Model {
    static associate(models) {
      PageHeader.belongsTo(models.User, { foreignKey: "updated_by", as: "editor" });
    }
  }

  PageHeader.init(
    {
      /** Fixed key the website asks for, e.g. "about", "news", "contact-regional-offices". */
      page_key: { type: DataTypes.STRING(60), primaryKey: true },
      /** { en, am } */
      title: { type: DataTypes.JSONB, allowNull: false },
      /** { en, am } */
      summary: { type: DataTypes.JSONB, allowNull: false },
      /** { src, attachment_id }, or null for the website's built-in photo */
      image: { type: DataTypes.JSONB, allowNull: true },
      sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      updated_by: { type: DataTypes.UUID, allowNull: true },
      created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
      sequelize,
      modelName: "PageHeader",
      tableName: "page_headers",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    },
  );

  return PageHeader;
};
