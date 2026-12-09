import express from "express";
import authRouter from "./auth.routes.js";
import userRouter from "./user.routes.js";
import aiRoutes from "./ai.routes.js";

const router = express.Router();

router.use("/auth", authRouter);
router.use("/users", userRouter);
router.use("/ai", aiRoutes);

export default router;
