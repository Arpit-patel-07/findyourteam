import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";
import {
  getProjectMessagesHandler,
  sendProjectMessageHandler,
} from "../../controllers/messageController.js";

const router = Router({ mergeParams: true });

router.get("/", authenticate, getProjectMessagesHandler);
router.post("/", authenticate, sendProjectMessageHandler);

export default router;
