import { CATEGORIES } from './constants.js';

/**
 * Props:
 *  filters   — { from, to, category } (from/to are "YYYY-MM-DD", "" = unset)
 *  onChange  — (nextFilters) => void
 *  onReset   — () => void   (optional; shows a Reset button)
 *  showCategory — boolean (the dashboard's analytics endpoint has no category filter)
 */
export default function ExpenseFilters({ filters, onChange, onReset, showCategory = true }) {
  const update = (field) => (event) => onChange({ ...filters, [field]: event.target.value });
  const rangeInvalid = Boolean(filters.from && filters.to && filters.from > filters.to);

  return (
    <div className="filters">
      <div className="field">
        <label htmlFor="filter-from">From</label>
        <input id="filter-from" type="date" value={filters.from} max={filters.to || undefined} onChange={update('from')} />
      </div>
      <div className="field">
        <label htmlFor="filter-to">To</label>
        <input id="filter-to" type="date" value={filters.to} min={filters.from || undefined} onChange={update('to')} />
      </div>
      {showCategory && (
        <div className="field">
          <label htmlFor="filter-category">Category</label>
          <select id="filter-category" value={filters.category} onChange={update('category')}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      )}
      {onReset && (
        <button type="button" className="btn filters__reset" onClick={onReset}>
          Reset
        </button>
      )}
      {rangeInvalid && <p className="field__error filters__error">“From” must be on or before “To”.</p>}
    </div>
  );
}

export function isRangeInvalid(filters) {
  return Boolean(filters.from && filters.to && filters.from > filters.to);
}
