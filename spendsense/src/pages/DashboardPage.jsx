import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';
import ExpenseFilters, { isRangeInvalid } from '../components/ExpenseFilters.jsx';
import SummaryCards from '../components/SummaryCards.jsx';
import CategoryBreakdown from '../components/CategoryBreakdown.jsx';
import ChartsSlot from '../components/ChartsSlot.jsx';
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

export default function DashboardPage() {
  const [range, setRange] = useState(() => ({ ...currentMonthRange(), category: '' }));
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const requestId = useRef(0);

  const rangeInvalid = isRangeInvalid(range);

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
    if (rangeInvalid) return;
    load();
  }, [load, rangeInvalid]);

  const breakdown = analytics?.categoryBreakdown ?? [];
  const isEmpty = analytics && (analytics.totalExpense ?? 0) === 0 && (analytics.totalIncome ?? 0) === 0 && breakdown.length === 0;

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

      {loading && (
        <>
          <Skeleton variant="stats" count={INCOME_ENABLED ? 3 : 1} label="Loading summary…" />
          <Skeleton variant="block" />
        </>
      )}
      {!loading && error && <ErrorBanner error={error} onRetry={load} />}

      {!loading && !error && !rangeInvalid && analytics && (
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
            <>
              <section className="card">
                <h2 className="card__title">Spending by category</h2>
                {breakdown.length > 0 ? (
                  <CategoryBreakdown items={breakdown} />
                ) : (
                  <p className="muted">No expenses recorded in this period.</p>
                )}
              </section>
              <ChartsSlot analytics={analytics} />
            </>
          )}
        </>
      )}

      <AiInsightsPanel range={{ from: range.from, to: range.to }} />
    </div>
  );
}
