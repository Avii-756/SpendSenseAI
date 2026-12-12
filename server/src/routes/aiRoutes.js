import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { postAiInsights } from "../controllers/aiController.js";

const router = Router();

router.use(requireAuth);
router.post("/insights", postAiInsights);

export default router;
