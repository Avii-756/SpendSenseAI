import { categoryColor } from './constants.js';
import { formatCurrency, formatDate } from './utils/format.js';
import Icon from './Icons.jsx';

/**
 * Props:
 *  expenses     — Expense[] (contract shape), already sorted
 *  deletingId   — _id of the row being deleted (or null)
 *  editingId    — _id of the row being edited (or null)
 *  onEdit(expense), onDelete(expense)
 */
export default function ExpenseList({ expenses, deletingId, editingId, onEdit, onDelete }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Description</th>
            <th>Category</th>
            <th>Payment</th>
            <th className="num">Amount</th>
            <th className="actions-col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((e) => {
            const isIncome = e.type === 'income';
            const busy = deletingId === e._id;
            return (
              <tr key={e._id} className={editingId === e._id ? 'is-editing' : undefined}>
                <td data-label="Date" className="cell-date">
                  {formatDate(e.date)}
                </td>
                <td data-label="Description">
                  <span className="desc">
                    <span className={`type-badge type-badge--${isIncome ? 'income' : 'expense'}`}>
                      <Icon name={isIncome ? 'down' : 'up'} size={14} />
                    </span>
                    {e.description || <span className="muted">—</span>}
                  </span>
                </td>
                <td data-label="Category">
                  <span className="chip">
                    <span className="dot" style={{ background: categoryColor(e.category) }} aria-hidden="true" />
                    {e.category}
                  </span>
                </td>
                <td data-label="Payment">{e.paymentMethod || <span className="muted">—</span>}</td>
                <td data-label="Amount" className={`num ${isIncome ? 'amount--income' : 'amount--expense'}`}>
                  {isIncome ? '+' : '−'}
                  {formatCurrency(e.amount)}
                </td>
                <td className="actions-col">
                  <button
                    type="button"
                    className="btn btn--small btn--icon"
                    onClick={() => onEdit(e)}
                    disabled={busy}
                    aria-label={`Edit ${e.description || e.category}`}
                  >
                    <Icon name="edit" size={15} />
                    <span className="btn__text">Edit</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn--small btn--icon btn--danger"
                    onClick={() => onDelete(e)}
                    disabled={busy}
                    aria-label={`Delete ${e.description || e.category}`}
                  >
                    <Icon name="trash" size={15} />
                    <span className="btn__text">{busy ? 'Deleting…' : 'Delete'}</span>
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
