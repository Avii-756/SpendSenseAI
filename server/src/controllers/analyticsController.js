import { getTransactionsForAnalytics } from "../models/analyticsModel.js";

function getDateRange(query) {
  const today = new Date().toISOString().slice(0, 10);
  const firstDayOfMonth = `${today.slice(0, 7)}-01`;
  const from = query.from ?? firstDayOfMonth;
  const to = query.to ?? today;

  const validDate = (value) =>
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) &&
    new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;

  if (!validDate(from) || !validDate(to) || from > to) {
    const error = new Error(
      "from and to must be valid YYYY-MM-DD dates, with from no later than to.",
    );
    error.statusCode = 400;
    error.code = "VALIDATION_ERROR";
    throw error;
  }

  return { from, to };
}

export async function getAnalyticsSummary(req, res, next) {
  try {
    const period = getDateRange(req.query);
    const transactions = await getTransactionsForAnalytics(
      req.supabase,
      req.user.id,
      period.from,
      period.to,
    );

    let totalExpense = 0;
    let totalIncome = 0;
    const categoryTotals = new Map();
    const monthlyTotals = new Map();

    for (const transaction of transactions) {
      const amount = Number(transaction.amount);
      const date = new Date(transaction.date);
      if (!Number.isFinite(amount) || Number.isNaN(date.getTime())) continue;

      const month = date.toISOString().slice(0, 7);
      if (!monthlyTotals.has(month)) {
        monthlyTotals.set(month, { month, expense: 0, income: 0 });
      }
      const monthEntry = monthlyTotals.get(month);

      if (transaction.type === "income") {
        totalIncome += amount;
        monthEntry.income += amount;
      } else if (transaction.type === "expense") {
        totalExpense += amount;
        monthEntry.expense += amount;
        const category = transaction.category || "Uncategorized";
        categoryTotals.set(
          category,
          (categoryTotals.get(category) || 0) + amount,
        );
      }
    }

    const roundMoney = (value) => Number(value.toFixed(2));

    return res.status(200).json({
      success: true,
      data: {
        totalExpense: roundMoney(totalExpense),
        totalIncome: roundMoney(totalIncome),
        balance: roundMoney(totalIncome - totalExpense),
        categoryBreakdown: [...categoryTotals.entries()]
          .map(([category, amount]) => ({
            category,
            amount: roundMoney(amount),
          }))
          .sort((a, b) => b.amount - a.amount),
        monthlyTrend: [...monthlyTotals.values()]
          .sort((a, b) => a.month.localeCompare(b.month))
          .map((item) => ({
            month: item.month,
            expense: roundMoney(item.expense),
            income: roundMoney(item.income),
          })),
      },
    });
  } catch (error) {
    return next(error);
  }
}
