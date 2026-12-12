import { getTransactionsForPeriod } from "../models/aiInsightsModel.js";
import { generateInsights } from "../services/aiService.js";

function validationError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  error.code = "VALIDATION_ERROR";
  return error;
}

function isDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function getPeriod(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw validationError("Request body must be a JSON object.");
  }

  const allowed = new Set(["from", "to"]);
  const unknown = Object.keys(body).filter((key) => !allowed.has(key));

  if (unknown.length) {
    throw validationError(`Unexpected field(s): ${unknown.join(", ")}.`);
  }

  const today = new Date().toISOString().slice(0, 10);
  const firstDayOfMonth = `${today.slice(0, 7)}-01`;

  const from = body.from ?? firstDayOfMonth;
  const to = body.to ?? today;

  if (!isDateOnly(from) || !isDateOnly(to)) {
    throw validationError(
      "from and to must be valid dates in YYYY-MM-DD format.",
    );
  }

  if (from > to) {
    throw validationError("'from' must be earlier than or equal to 'to'.");
  }

  const dayCount =
    (Date.parse(`${to}T00:00:00.000Z`) - Date.parse(`${from}T00:00:00.000Z`)) /
    86400000;

  if (dayCount > 366) {
    throw validationError(
      "The selected period cannot exceed 367 calendar days.",
    );
  }

  return { from, to };
}

export async function postAiInsights(req, res, next) {
  try {
    const period = getPeriod(req.body);

    const transactions = await getTransactionsForPeriod(
      req.supabase,
      req.user.id,
      period.from,
      period.to,
    );

    let totalExpense = 0;
    let totalIncome = 0;

    const categoryTotals = new Map();

    for (const transaction of transactions) {
      const amount = Number(transaction.amount);

      if (!Number.isFinite(amount)) continue;

      if (transaction.type === "income") {
        totalIncome += amount;
      } else if (transaction.type === "expense") {
        totalExpense += amount;

        const category = transaction.category || "Uncategorized";

        categoryTotals.set(
          category,
          (categoryTotals.get(category) || 0) + amount,
        );
      }
    }

    const topCategoryEntry = [...categoryTotals.entries()].sort(
      (a, b) => b[1] - a[1],
    )[0];

    const roundMoney = (amount) => Number(amount.toFixed(2));

    const spendingSummary = {
      transactionCount: transactions.length,
      totalExpense: roundMoney(totalExpense),
      totalIncome: roundMoney(totalIncome),
      balance: roundMoney(totalIncome - totalExpense),

      categoryBreakdown: [...categoryTotals.entries()]
        .map(([category, amount]) => ({
          category,
          amount: roundMoney(amount),
        }))
        .sort((a, b) => b.amount - a.amount),

      topCategory: topCategoryEntry
        ? {
            category: topCategoryEntry[0],
            amount: roundMoney(topCategoryEntry[1]),
          }
        : null,
    };

    // Generate AI insights using Gemini
    const insights = await generateInsights(spendingSummary, period);

    return res.status(200).json({
      success: true,
      data: insights,
    });
  } catch (error) {
    return next(error);
  }
}
