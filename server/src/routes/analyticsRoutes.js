import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { getAnalyticsSummary } from "../controllers/analyticsController.js";

const router = Router();

router.use(requireAuth);
router.get("/summary", getAnalyticsSummary);

export default router;
