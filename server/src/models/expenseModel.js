import { EXPENSE_COLUMNS, toExpenseResponse } from "../utils/expenseMapper.js";

function throwDatabaseError(error) {
  const dbError = new Error(error.message || "Database operation failed.");
  dbError.statusCode = 500;
  dbError.code = error.code || "DATABASE_ERROR";
  throw dbError;
}

async function createExpense(supabase, userId, expenseData) {
  const { data, error } = await supabase
    .from("expenses")
    .insert({
      user_id: userId,
      amount: expenseData.amount,
      type: expenseData.type,
      category: expenseData.category,
      description: expenseData.description ?? null,
      date: expenseData.date,
      payment_method: expenseData.paymentMethod ?? null,
    })
    .select(EXPENSE_COLUMNS)
    .single();

  if (error) throwDatabaseError(error);
  return toExpenseResponse(data);
}

async function getExpenses(supabase, userId, filters = {}) {
  let query = supabase
    .from("expenses")
    .select(EXPENSE_COLUMNS)
    .eq("user_id", userId);

  if (filters.from) query = query.gte("date", filters.from);
  if (filters.to) query = query.lte("date", filters.to);
  if (filters.category) query = query.eq("category", filters.category);

  const { data, error } = await query.order("date", { ascending: false });

  if (error) throwDatabaseError(error);
  return (data ?? []).map(toExpenseResponse);
}

async function getExpenseById(supabase, userId, expenseId) {
  const { data, error } = await supabase
    .from("expenses")
    .select(EXPENSE_COLUMNS)
    .eq("id", expenseId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throwDatabaseError(error);
  return toExpenseResponse(data);
}

async function updateExpense(supabase, userId, expenseId, updates) {
  const dbUpdates = {};

  if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
  if (updates.type !== undefined) dbUpdates.type = updates.type;
  if (updates.category !== undefined) dbUpdates.category = updates.category;
  if (updates.description !== undefined) dbUpdates.description = updates.description;
  if (updates.date !== undefined) dbUpdates.date = updates.date;
  if (updates.paymentMethod !== undefined) {
    dbUpdates.payment_method = updates.paymentMethod;
  }

  const { data, error } = await supabase
    .from("expenses")
    .update(dbUpdates)
    .eq("id", expenseId)
    .eq("user_id", userId)
    .select(EXPENSE_COLUMNS)
    .maybeSingle();

  if (error) throwDatabaseError(error);
  return toExpenseResponse(data);
}

async function deleteExpense(supabase, userId, expenseId) {
  const { data, error } = await supabase
    .from("expenses")
    .delete()
    .eq("id", expenseId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error) throwDatabaseError(error);
  return Boolean(data);
}

export {
  createExpense,
  getExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
};
