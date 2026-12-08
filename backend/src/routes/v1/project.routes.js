import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";
import { requireVerifiedProfessional } from "../../middleware/roleMiddleware.js";
import {
  createProjectHandler,
  getAllProjectsHandler,
  getProjectByIdHandler,
} from "../../controllers/projectController.js";
import roleRoutes from "./role.routes.js";

const router = Router();

router.get("/", getAllProjectsHandler);
router.get("/:id", getProjectByIdHandler);

router.post("/", authenticate, requireVerifiedProfessional, createProjectHandler);

// Nested role routes under a project
router.use("/:projectId/roles", roleRoutes);

export default router;