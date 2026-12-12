import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  listExpenses,
  createExpenseRecord,
  getExpenseRecord,
  updateExpenseRecord,
  deleteExpenseRecord,
} from "../controllers/expenseController.js";

const router = Router();

// Every expense endpoint requires a valid Supabase access token.
router.use(requireAuth);

router.get("/", listExpenses);
router.post("/", createExpenseRecord);
router.get("/:id", getExpenseRecord);
router.put("/:id", updateExpenseRecord);
router.delete("/:id", deleteExpenseRecord);

export default router;
