// Sample data follows the exact Person B analytics response contract.
// Replace this fixture with the shared API service when integration is ready.
const mockAnalytics = {
  totalExpense: 12500,
  totalIncome: 20000,
  balance: 7500,
  categoryBreakdown: [
    { category: "Food", amount: 3200 },
    { category: "Shopping", amount: 2600 },
    { category: "Travel", amount: 1800 },
    { category: "Education", amount: 2400 },
    { category: "Bills", amount: 1500 },
    { category: "Other", amount: 1000 },
  ],
  monthlyTrend: [
    { month: "2026-07", expense: 9200, income: 18000 },
    { month: "2026-08", expense: 10800, income: 19000 },
    { month: "2026-09", expense: 9700, income: 18500 },
    { month: "2026-10", expense: 11600, income: 20000 },
    { month: "2026-11", expense: 10300, income: 19500 },
    { month: "2026-12", expense: 12500, income: 20000 },
  ],
};

export default mockAnalytics;
