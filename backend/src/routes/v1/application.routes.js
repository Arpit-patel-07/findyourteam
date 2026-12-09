import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";

import {
  getMyApplicationsHandler,
  updateApplicationStatusHandler,
} from "../../controllers/applicationController.js";

const router = Router();

router.get("/me", authenticate, getMyApplicationsHandler);
router.patch("/:id/status", authenticate, updateApplicationStatusHandler);

export default router;
