"use strict";

const { Model } = require("sequelize");

/** A map type, shown as a tab on the geological maps page. */
module.exports = (sequelize, DataTypes) => {
  class MapType extends Model {
    static associate(models) {
      MapType.hasMany(models.GeoMap, { foreignKey: "type_id", as: "maps" });
    }
  }

  MapType.init(
    {
      type_id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      slug: { type: DataTypes.STRING(80), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(120), allowNull: false },
      name_am: { type: DataTypes.STRING(120), allowNull: true },
      description: { type: DataTypes.STRING(400), allowNull: true },
      description_am: { type: DataTypes.STRING(400), allowNull: true },
      /** Drawn thumbnail style: geology, hydro, hazard, geophys, geochem or mineral. */
      style: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "geology" },
      sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
      sequelize,
      modelName: "MapType",
      tableName: "map_types",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    },
  );

  return MapType;
};
