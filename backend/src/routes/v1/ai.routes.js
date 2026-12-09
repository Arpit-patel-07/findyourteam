import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";
import { aiRateLimit } from "../../middleware/aiRateLimit.js";
import {
  generateProjectHandler,
  matchAnalysisHandler,
} from "../../controllers/aiController.js";

const router = Router();

router.post("/generate-project", authenticate, aiRateLimit, generateProjectHandler);
router.post("/match-analysis", authenticate, aiRateLimit, matchAnalysisHandler);

export default router;
