import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

export const VerificationRequest = sequelize.define(
  "VerificationRequest",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    employeeId: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    companyName: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    documentUrl: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("PENDING", "APPROVED", "REJECTED"),
      allowNull: false,
      defaultValue: "PENDING",
    },
    reviewerNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    reviewedBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    reviewedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "verification_requests",
    timestamps: true,
  }
);
