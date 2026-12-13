import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';
import ExpenseFilters, { isRangeInvalid } from '../components/ExpenseFilters.jsx';
import SummaryCards from '../components/SummaryCards.jsx';
import CategoryBreakdown from '../components/CategoryBreakdown.jsx';
import ChartsSlot, { chartsAvailable } from '../components/ChartsSlot.jsx';
import AiInsightsPanel from '../components/AiInsightsPanel.jsx';
import { Skeleton, EmptyState, ErrorBanner } from '../components/Feedback.jsx';
import Icon from '../components/Icons.jsx';
import { INCOME_ENABLED } from '../components/constants.js';
import { currentMonthRange, formatDate, toIsoDate } from '../components/utils/format.js';

function periodLabel({ from, to }) {
  if (from && to) return `${formatDate(toIsoDate(from))} – ${formatDate(toIsoDate(to))}`;
  if (from) return `From ${formatDate(toIsoDate(from))}`;
  if (to) return `Until ${formatDate(toIsoDate(to))}`;
  return 'All time';
}

/**
 * Fallback used only when Person D's charts (client/src/charts/AnalyticsDashboard.jsx)
 * are not present: summary cards + CSS category bars from GET /api/analytics/summary.
 */
function BuiltInAnalytics({ range }) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getAnalyticsSummary({ from: range.from, to: range.to });
      if (id === requestId.current) setAnalytics(data);
    } catch (err) {
      if (id === requestId.current) setError(err);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [range.from, range.to]);

  useEffect(() => {
    load();
  }, [load]);

  const breakdown = analytics?.categoryBreakdown ?? [];
  const isEmpty =
    analytics &&
    (analytics.totalExpense ?? 0) === 0 &&
    (analytics.totalIncome ?? 0) === 0 &&
    breakdown.length === 0;

  if (loading) {
    return (
      <>
        <Skeleton variant="stats" count={INCOME_ENABLED ? 3 : 1} label="Loading summary…" />
        <Skeleton variant="block" />
      </>
    );
  }
  if (error) return <ErrorBanner error={error} onRetry={load} />;
  if (!analytics) return null;

  return (
    <>
      <SummaryCards analytics={analytics} />
      {isEmpty ? (
        <div className="card">
          <EmptyState
            title="No transactions in this period"
            message="Add transactions on the Expenses page or pick a different date range."
          />
        </div>
      ) : (
        <section className="card">
          <h2 className="card__title">Spending by category</h2>
          {breakdown.length > 0 ? (
            <CategoryBreakdown items={breakdown} />
          ) : (
            <p className="muted">No expenses recorded in this period.</p>
          )}
        </section>
      )}
    </>
  );
}

export default function DashboardPage() {
  const [range, setRange] = useState(() => ({ ...currentMonthRange(), category: '' }));
  const rangeInvalid = isRangeInvalid(range);

  return (
    <div className="page">
      <section className="hero">
        <div>
          <p className="hero__eyebrow">Overview</p>
          <h1 className="hero__title">Your spending at a glance</h1>
          <p className="hero__sub">
            <Icon name="calendar" size={15} />
            {periodLabel(range)}
          </p>
        </div>
        <a className="btn btn--hero" href="#/expenses">
          <Icon name="plus" size={16} />
          Add transaction
        </a>
      </section>

      <div className="card">
        <ExpenseFilters
          filters={range}
          showCategory={false}
          onChange={setRange}
          onReset={() => setRange({ ...currentMonthRange(), category: '' })}
        />
      </div>

      {!rangeInvalid &&
        (chartsAvailable ? (
          // Person D's dashboard fetches and renders totals + charts itself.
          <ChartsSlot
            fetchAnalytics={api.getAnalyticsSummary}
            from={range.from}
            to={range.to}
            showIncome={INCOME_ENABLED}
          />
        ) : (
          <BuiltInAnalytics range={range} />
        ))}

      <AiInsightsPanel range={{ from: range.from, to: range.to }} />
    </div>
  );
}
