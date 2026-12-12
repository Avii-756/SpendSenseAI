import { INCOME_ENABLED } from './constants.js';
import { formatCurrency } from './utils/format.js';
import Icon from './Icons.jsx';

/** Props: analytics — { totalExpense, totalIncome, balance, ... } from GET /api/analytics/summary */
export default function SummaryCards({ analytics }) {
  const cards = [
    { label: 'Total expenses', value: analytics.totalExpense, tone: 'expense', icon: 'up' },
  ];
  if (INCOME_ENABLED) {
    cards.push(
      { label: 'Total income', value: analytics.totalIncome, tone: 'income', icon: 'down' },
      {
        label: 'Balance',
        value: analytics.balance,
        tone: analytics.balance < 0 ? 'expense' : 'income',
        icon: 'scale',
      }
    );
  }
  return (
    <div className="stat-grid">
      {cards.map((card) => (
        <div key={card.label} className={`card stat stat--${card.tone}`}>
          <span className="stat__icon">
            <Icon name={card.icon} size={20} />
          </span>
          <div>
            <p className="stat__label">{card.label}</p>
            <p className={`stat__value amount--${card.tone}`}>{formatCurrency(card.value)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
