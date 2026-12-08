import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

export const User = sequelize.define(
  "User",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM("STUDENT", "PROFESSIONAL", "ADMIN"),
      allowNull: false,
      defaultValue: "STUDENT",
    },

    isVerifiedProfessional: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    
    employeeId: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    companyName: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },
    skills: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
    },
    weeklyHours: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 10,
    },
    bio: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    githubUrl: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    portfolioUrl: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
  },
  {
    tableName: "users",
    timestamps: true,
  }
);
