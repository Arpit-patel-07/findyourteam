import app from "./app.js";
import {env} from "./config/env.js"
import { connectDB } from "./config/db.js";
import "./models/index.js";
import { sequelize } from "./models/index.js";

async function databaseConnection(){

    try {
        await sequelize.authenticate();
        await sequelize.sync({ alter: true });
        console.log("database conection succesfully.")
        bootstrap();
    } catch (error) {
        console.log(error);
    }
}

async function bootstrap() {
  try {
    await connectDB();
    app.listen(env.port, () => {
      console.log(`FindYourTeam API running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
}


databaseConnection();
