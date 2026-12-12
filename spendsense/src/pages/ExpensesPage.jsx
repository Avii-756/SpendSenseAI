import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';
import ExpenseForm from '../components/ExpenseForm.jsx';
import ExpenseFilters, { isRangeInvalid } from '../components/ExpenseFilters.jsx';
import ExpenseList from '../components/ExpenseList.jsx';
import { Skeleton, EmptyState, ErrorBanner } from '../components/Feedback.jsx';
import { sortByDateDesc } from '../components/utils/format.js';

const NO_FILTERS = { from: '', to: '', category: '' };

export default function ExpensesPage({ notify }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const requestId = useRef(0);

  const rangeInvalid = isRangeInvalid(filters);

  const load = useCallback(async () => {
    const id = ++requestId.current; // ignore stale responses when filters change quickly
    setLoading(true);
    setLoadError(null);
    try {
      const data = await api.listExpenses(filters);
      if (id === requestId.current) setExpenses(sortByDateDesc(data ?? []));
    } catch (err) {
      if (id === requestId.current) setLoadError(err);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    if (rangeInvalid) return; // inline message is shown by the filter component
    load();
  }, [load, rangeInvalid]);

  // Returns true on success so the form knows whether to reset itself.
  async function handleSubmit(payload) {
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        await api.updateExpense(editing._id, payload);
        notify('success', 'Transaction updated.');
        setEditing(null);
      } else {
        await api.createExpense(payload);
        notify('success', 'Transaction added.');
      }
      await load();
      return true;
    } catch (err) {
      setFormError(err);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(expense) {
    const label = expense.description || expense.category;
    if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return;
    setDeletingId(expense._id);
    try {
      await api.deleteExpense(expense._id);
      notify('success', 'Transaction deleted.');
      if (editing?._id === expense._id) setEditing(null);
      await load();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setDeletingId(null);
    }
  }

  const hasFilters = Boolean(filters.from || filters.to || filters.category);

  return (
    <div className="page">
      <div>
        <h1 className="page__title">Expenses</h1>
        <p className="muted">Add, edit and filter your transactions.</p>
      </div>
      <div className="split">
        <aside className="split__side">
          <ErrorBanner error={formError} />
          <ExpenseForm
            key={editing?._id ?? 'new'}
            expense={editing}
            saving={saving}
            onSubmit={handleSubmit}
            onCancel={() => {
              setEditing(null);
              setFormError(null);
            }}
          />
        </aside>

        <section className="split__main card">
          <div className="card__head">
            <h2 className="card__title">Transactions</h2>
            {!loading && !loadError && <span className="muted">{expenses.length} shown</span>}
          </div>

          <ExpenseFilters filters={filters} onChange={setFilters} onReset={() => setFilters(NO_FILTERS)} />

          {loading && <Skeleton variant="rows" count={5} label="Loading transactions…" />}
          {!loading && loadError && <ErrorBanner error={loadError} onRetry={load} />}
          {!loading && !loadError && !rangeInvalid && expenses.length === 0 && (
            <EmptyState
              title={hasFilters ? 'No transactions match these filters' : 'No transactions yet'}
              message={hasFilters ? 'Try widening the dates or choosing another category.' : 'Add your first one using the form.'}
            />
          )}
          {!loading && !loadError && !rangeInvalid && expenses.length > 0 && (
            <ExpenseList
              expenses={expenses}
              editingId={editing?._id ?? null}
              deletingId={deletingId}
              onEdit={(expense) => {
                setFormError(null);
                setEditing(expense);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onDelete={handleDelete}
            />
          )}
        </section>
      </div>
    </div>
  );
}
