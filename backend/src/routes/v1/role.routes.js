import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";
import { requireVerifiedProfessional } from "../../middleware/roleMiddleware.js";
import { createProjectRoleHandler } from "../../controllers/roleController.js";

// mergeParams: true lets this router read :projectId from the parent route
const router = Router({ mergeParams: true });

router.post(
  "/",
  authenticate,
  requireVerifiedProfessional,
  createProjectRoleHandler
);

export default router;
