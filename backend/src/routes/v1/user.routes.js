import {Router} from "express";
import { authenticate } from "../../middleware/authMiddleware.js";
import { me, updateProfile } from "../../controllers/userController.js";

const router = Router();

router.get("/me", authenticate, me);
router.patch("/me",authenticate, updateProfile);

export default router;
