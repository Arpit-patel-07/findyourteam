import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

export const Application = sequelize.define(
  "Application",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },

    roleId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },

    applicantId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },

    pitchNote: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    
    status: {
      type: DataTypes.ENUM("PENDING", "ACCEPTED", "REJECTED", "WITHDRAWN"),
      allowNull: false,
      defaultValue: "PENDING",
    },
  },
  {
    tableName: "applications",
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ["roleId", "applicantId"],
      },
    ],
  }
);
