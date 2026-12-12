const EXPENSE_COLUMNS = [
  "id",
  "user_id",
  "amount",
  "type",
  "category",
  "description",
  "date",
  "payment_method",
  "created_at",
  "updated_at",
].join(",");

function toExpenseResponse(row) {
  if (!row) return null;

  return {
    _id: row.id,
    userId: row.user_id,
    amount: Number(row.amount),
    type: row.type,
    category: row.category,
    description: row.description,
    date: row.date,
    paymentMethod: row.payment_method,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export { EXPENSE_COLUMNS, toExpenseResponse };
