import { useEffect, useState } from "react";
import CategoryBreakdownChart from "./CategoryBreakdownChart";
import MonthlyTrendChart from "./MonthlyTrendChart";
import mockAnalytics from "./mockAnalytics";
import { formatCurrency, safeNumber } from "./chartFormatters";

const styles = `
.chart-analytics {
  color: #172033;
  width: 100%;
  font-family: inherit;
  text-align: left;
}

.chart-analytics * {
  box-sizing: border-box;
}

.chart-analytics-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 22px;
}

.chart-analytics-title {
  margin: 0;
  font-size: clamp(22px, 3vw, 28px);
  font-weight: 750;
  letter-spacing: -.7px;
  color: #172033;
}

.chart-analytics-subtitle {
  margin: 6px 0 0;
  color: #64748b;
  font-size: 13px;
}

.chart-period {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 9px 12px;
  background: #ffffff;
  color: #172033;
  font: inherit;
  font-size: 13px;
}

.chart-stat-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 18px;
}

.chart-stat-card {
  background: #ffffff;
  color: #172033;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 18px;
  box-shadow: 0 5px 20px rgba(15, 23, 42, .035);
  min-width: 0;
}

.chart-stat-label {
  color: #64748b;
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 10px;
}

.chart-stat-value {
  color: #172033;
  font-size: clamp(19px, 2.4vw, 25px);
  font-weight: 750;
  letter-spacing: -.5px;
  overflow-wrap: anywhere;
}

.chart-stat-note {
  margin-top: 7px;
  color: #64748b;
  font-size: 11px;
}

.chart-panel-grid {
  display: grid;
  grid-template-columns: minmax(0, .9fr) minmax(0, 1.5fr);
  gap: 16px;
}

.chart-panel {
  background: #ffffff;
  color: #172033;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 18px;
  box-shadow: 0 5px 20px rgba(15, 23, 42, .035);
  min-width: 0;
}

.chart-panel-heading {
  margin: 0;
  color: #172033;
  font-size: 15px;
  font-weight: 700;
}

.chart-panel-description {
  margin: 5px 0 12px;
  color: #64748b;
  font-size: 11px;
}

.chart-chart-wrap {
  width: 100%;
  height: 280px;
  min-width: 0;
}

.chart-trend-chart {
  height: 280px;
}

.chart-chart-empty {
  min-height: 220px;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 24px;
  text-align: center;
  color: #64748b;
  font-size: 13px;
  background: #ffffff;
  border: 1px dashed #e2e8f0;
  border-radius: 12px;
}

.chart-alert {
  padding: 13px 15px;
  margin-bottom: 16px;
  border-radius: 12px;
  font-size: 13px;
}

.chart-alert-error {
  background: #fff1f2;
  border: 1px solid #fecdd3;
  color: #be123c;
}

.chart-alert-info {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  color: #1d4ed8;
}

.chart-loading {
  color: #64748b;
  padding: 36px 12px;
  text-align: center;
  font-size: 14px;
}

.chart-retry {
  border: 0;
  border-radius: 8px;
  background: #be123c;
  color: white;
  padding: 7px 11px;
  margin-left: 10px;
  cursor: pointer;
  font-weight: 600;
}

.chart-retry:hover {
  opacity: .88;
}

@media (max-width: 760px) {
  .chart-panel-grid {
    grid-template-columns: 1fr;
  }

  .chart-chart-wrap {
    height: 260px;
  }
}

@media (max-width: 520px) {
  .chart-stat-grid {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .chart-stat-card {
    padding: 15px;
  }

  .chart-panel {
    padding: 14px;
  }
}
`;

function StatCard({ label, value, note }) {
  return (
    <div className="chart-stat-card">
      <div className="chart-stat-label">{label}</div>
      <div className="chart-stat-value">{value}</div>
      <div className="chart-stat-note">{note}</div>
    </div>
  );
}

export default function AnalyticsDashboard({
  fetchAnalytics,
  from = "",
  to = "",
  currency = "INR",
  useMockData = false,
  showIncome = true,
}) {
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: "" });

  const requestKey = `${from}|${to}|${reloadKey}`;
  const missingFetcher = !useMockData && typeof fetchAnalytics !== "function";

  useEffect(() => {
    if (useMockData || missingFetcher) return;

    let cancelled = false;

    async function load() {
      let next;
      try {
        const response = await fetchAnalytics({ from, to });

        if (response?.success === false) {
          throw new Error(
            response?.error?.message || "Unable to load analytics."
          );
        }

        const payload =
          response?.success === true ? response.data : response;

        if (!payload || typeof payload !== "object") {
          throw new Error("The analytics API returned an invalid response.");
        }

        next = { key: requestKey, data: payload, error: "" };
      } catch (err) {
        next = {
          key: requestKey,
          data: null,
          error:
            err?.message || "Something went wrong while loading analytics.",
        };
      }

      if (!cancelled) setResult(next);
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [fetchAnalytics, from, to, useMockData, missingFetcher, requestKey]);

  const handleRetry = () => setReloadKey((k) => k + 1);

  // Derived during render, so no setState is needed inside the effect
  const analytics = useMockData ? mockAnalytics : result.data;
  const loading =
    !useMockData && !missingFetcher && result.key !== requestKey;
  const error = missingFetcher
    ? "Analytics API function is missing. Pass the shared API service through fetchAnalytics, or enable useMockData."
    : useMockData || result.key !== requestKey
      ? ""
      : result.error;

  const totalExpense = safeNumber(analytics?.totalExpense);
  const totalIncome = safeNumber(analytics?.totalIncome);

  const balance = Number.isFinite(Number(analytics?.balance))
    ? Number(analytics.balance)
    : totalIncome - totalExpense;

  if (loading) {
    return (
      <section className="chart-analytics">
        <style>{styles}</style>
        <div className="chart-loading">
          Loading your spending analytics…
        </div>
      </section>
    );
  }

  return (
    <section className="chart-analytics">
      <style>{styles}</style>

      <div className="chart-analytics-header">
        <div>
          <h2 className="chart-analytics-title">
            Spending Analytics
          </h2>

          <p className="chart-analytics-subtitle">
            Understand where your money goes and track your monthly progress.
          </p>
        </div>

        {(from || to) && (
          <div className="chart-period">
            {from || "Beginning"} – {to || "Today"}
          </div>
        )}
      </div>

      {error && (
        <div className="chart-alert chart-alert-error" role="alert">
          {error}

          <button
            className="chart-retry"
            onClick={handleRetry}
            type="button"
          >
            Try again
          </button>
        </div>
      )}

      {!error && !analytics && (
        <div className="chart-alert chart-alert-info">
          Analytics data is not available.
        </div>
      )}

      {analytics && (
        <>
          <div className="chart-stat-grid">
            <StatCard
              label="Total Expenses"
              value={formatCurrency(totalExpense, currency)}
              note="Total money spent in this period"
            />

            {showIncome && (
              <StatCard
                label="Total Income"
                value={formatCurrency(totalIncome, currency)}
                note="Total money received in this period"
              />
            )}

            <StatCard
              label="Available Balance"
              value={formatCurrency(balance, currency)}
              note="Income minus expenses"
            />
          </div>

          {totalExpense === 0 &&
            (!Array.isArray(analytics.categoryBreakdown) ||
              analytics.categoryBreakdown.every(
                (item) => safeNumber(item?.amount) === 0
              )) && (
              <div className="chart-alert chart-alert-info">
                No expenses recorded for this period.
                Your charts will appear when spending data is available.
              </div>
            )}

          <div className="chart-panel-grid">
            <div className="chart-panel">
              <h3 className="chart-panel-heading">
                Category Breakdown
              </h3>

              <p className="chart-panel-description">
                How your expenses are distributed
              </p>

              <CategoryBreakdownChart
                data={analytics.categoryBreakdown}
                currency={currency}
              />
            </div>

            <div className="chart-panel">
              <h3 className="chart-panel-heading">
                Monthly Trend
              </h3>

              <p className="chart-panel-description">
                Compare your income and expenses over time
              </p>

              <MonthlyTrendChart
                data={analytics.monthlyTrend}
                currency={currency}
                showIncome={showIncome}
              />
            </div>
          </div>
        </>
      )}
    </section>
  );
}