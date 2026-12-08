import { Sequelize } from "sequelize";
import { env } from "./env.js";

export const sequelize = new Sequelize(env.databaseUrl, {
  dialect: "mysql",
  logging: env.nodeEnv === "development" ? console.log : false,
  dialectOptions: {
    connectTimeout: 10000,
    allowPublicKeyRetrieval: true,
  },
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
});

export async function connectDB() {
  await sequelize.authenticate();
  console.log("MySQL connected via Sequelize");
}
