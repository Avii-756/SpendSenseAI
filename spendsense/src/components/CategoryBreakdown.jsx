import { categoryColor } from './constants.js';
import { formatCurrency } from './utils/format.js';

/**
 * Lightweight CSS bars for categoryBreakdown (no chart library).
 * Person D's Recharts components live separately in client/src/charts.
 * Props: items — [{ category, amount }]
 */
export default function CategoryBreakdown({ items }) {
  const total = items.reduce((sum, item) => sum + item.amount, 0);
  const max = items.reduce((m, item) => Math.max(m, item.amount), 0);

  return (
    <ul className="breakdown">
      {items.map((item) => {
        const percent = total > 0 ? Math.round((item.amount / total) * 100) : 0;
        const width = max > 0 ? (item.amount / max) * 100 : 0;
        const color = categoryColor(item.category);
        return (
          <li key={item.category} className="breakdown__row">
            <div className="breakdown__head">
              <span className="breakdown__name">
                <span className="dot" style={{ background: color }} aria-hidden="true" />
                {item.category}
              </span>
              <span className="breakdown__value">
                <strong>{formatCurrency(item.amount)}</strong>
                <span className="muted"> · {percent}%</span>
              </span>
            </div>
            <div className="breakdown__track" aria-hidden="true">
              <div className="breakdown__bar" style={{ width: `${width}%`, background: color }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
