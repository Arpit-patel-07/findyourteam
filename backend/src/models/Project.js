import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

export const Project = sequelize.define(
  "Project",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    ownerId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(160),
      allowNull: false,
    },
    summary: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    stage: {
      type: DataTypes.ENUM("IDEA", "MVP", "BETA", "LIVE"),
      allowNull: false,
      defaultValue: "IDEA",
    },
    compensationType: {
      type: DataTypes.ENUM("UNPAID", "PAID_STIPEND", "REVENUE_SHARE"),
      allowNull: false,
      defaultValue: "UNPAID",
    },

    compensationDetails: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("OPEN", "IN_PROGRESS", "CLOSED"),
      allowNull: false,
      defaultValue: "OPEN",
    },
  },
  {
    tableName: "projects",
    timestamps: true,
  }
);
