"use strict";

const { Model } = require("sequelize");

/** Admin-managed content for one Services section page (/services/<slug>). */
module.exports = (sequelize, DataTypes) => {
  class ServicePage extends Model {
    static associate(models) {
      ServicePage.belongsTo(models.User, { foreignKey: "updated_by", as: "editor" });
    }
  }

  ServicePage.init(
    {
      service_page_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      section: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "services" },
      slug: { type: DataTypes.STRING(80), allowNull: false },
      /** { en, am } */
      title: { type: DataTypes.JSONB, allowNull: false },
      /** { en, am } */
      summary: { type: DataTypes.JSONB, allowNull: false },
      /** intro, highlightsTitle, highlights, details (see validators/servicePage) */
      content: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
      sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      updated_by: { type: DataTypes.UUID, allowNull: true },
      created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
      sequelize,
      modelName: "ServicePage",
      tableName: "service_pages",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    },
  );

  return ServicePage;
};
