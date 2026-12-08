import { Router } from "express";
import { sequelize } from "../config/db.js";
import { redis } from "../config/redis.js";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    await sequelize.authenticate();
    const redisPong = await redis.ping();
    res.status(200).json({
      status: "ok",
      postgres: "connected (Sequelize)",
      redis: redisPong === "PONG" ? "connected" : "unknown",
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: err.message,
    });
  }
});

export default router;
