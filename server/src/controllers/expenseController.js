import {
  createExpense,
  getExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
} from "../models/expenseModel.js";
import { validateExpense } from "../validators/expenseValidator.js";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  error.code = "VALIDATION_ERROR";
  return error;
}

function validateId(id) {
  if (!UUID_PATTERN.test(id)) {
    throw badRequest("Expense ID must be a valid UUID.");
  }
}

function parseDateFilter(value, fieldName) {
  if (value === undefined) return undefined;

  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
    throw badRequest(`${fieldName} must be a valid date.`);
  }

  return value;
}

export async function listExpenses(req, res, next) {
  try {
    const from = parseDateFilter(req.query.from, "from");
    const to = parseDateFilter(req.query.to, "to");
    const category =
      typeof req.query.category === "string"
        ? req.query.category.trim()
        : undefined;

    if (
      req.query.category !== undefined &&
      (!category || category.length > 80)
    ) {
      throw badRequest(
        "category must be a non-empty string of at most 80 characters.",
      );
    }

    if (from && to && new Date(from) > new Date(to)) {
      throw badRequest("'from' must be earlier than or equal to 'to'.");
    }

    const expenses = await getExpenses(req.supabase, req.user.id, {
      from,
      to,
      category,
    });

    return res.status(200).json({ success: true, data: expenses });
  } catch (error) {
    return next(error);
  }
}

export async function createExpenseRecord(req, res, next) {
  try {
    const expenseData = validateExpense(req.body);
    const expense = await createExpense(req.supabase, req.user.id, expenseData);

    return res.status(201).json({ success: true, data: expense });
  } catch (error) {
    return next(error);
  }
}

export async function getExpenseRecord(req, res, next) {
  try {
    validateId(req.params.id);

    const expense = await getExpenseById(
      req.supabase,
      req.user.id,
      req.params.id,
    );

    if (!expense) {
      return res.status(404).json({
        success: false,
        error: { code: "EXPENSE_NOT_FOUND", message: "Expense not found." },
      });
    }

    return res.status(200).json({ success: true, data: expense });
  } catch (error) {
    return next(error);
  }
}

export async function updateExpenseRecord(req, res, next) {
  try {
    validateId(req.params.id);
    const updates = validateExpense(req.body, { partial: true });

    const expense = await updateExpense(
      req.supabase,
      req.user.id,
      req.params.id,
      updates,
    );

    if (!expense) {
      return res.status(404).json({
        success: false,
        error: { code: "EXPENSE_NOT_FOUND", message: "Expense not found." },
      });
    }

    return res.status(200).json({ success: true, data: expense });
  } catch (error) {
    return next(error);
  }
}

export async function deleteExpenseRecord(req, res, next) {
  try {
    validateId(req.params.id);

    const deleted = await deleteExpense(
      req.supabase,
      req.user.id,
      req.params.id,
    );

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: { code: "EXPENSE_NOT_FOUND", message: "Expense not found." },
      });
    }

    return res.status(200).json({ success: true, message: "Deleted" });
  } catch (error) {
    return next(error);
  }
}
