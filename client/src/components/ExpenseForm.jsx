import { useState } from 'react';
import {
  CATEGORIES,
  PAYMENT_METHODS,
  INCOME_ENABLED,
  MAX_DESCRIPTION_LENGTH,
} from './constants.js';
import { toInputDate, toIsoDate, todayInput } from './utils/format.js';

function initialValues(expense) {
  if (!expense) {
    return {
      type: 'expense',
      amount: '',
      category: CATEGORIES[0],
      description: '',
      date: todayInput(),
      paymentMethod: PAYMENT_METHODS[0],
    };
  }
  return {
    type: expense.type || 'expense',
    amount: String(expense.amount ?? ''),
    category: expense.category || CATEGORIES[0],
    description: expense.description || '',
    date: toInputDate(expense.date) || todayInput(),
    paymentMethod: expense.paymentMethod || PAYMENT_METHODS[0],
  };
}

// Keep an existing value selectable even if it is not in our UI list.
const withCurrent = (list, value) => (value && !list.includes(value) ? [...list, value] : list);

function validate(values) {
  const errors = {};
  const amount = Number(values.amount);
  if (values.amount === '' || !Number.isFinite(amount)) errors.amount = 'Enter a valid amount.';
  else if (amount <= 0) errors.amount = 'Amount must be greater than 0.';
  else if (amount > 1e9) errors.amount = 'Amount is too large.';
  if (!values.category) errors.category = 'Choose a category.';
  if (!values.date || Number.isNaN(Date.parse(values.date))) errors.date = 'Choose a valid date.';
  if (values.description.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Keep it under ${MAX_DESCRIPTION_LENGTH} characters.`;
  }
  return errors;
}

/**
 * Props:
 *  expense   — Expense (contract shape) when editing, otherwise null/undefined
 *  saving    — boolean, disables the form while the request is in flight
 *  onSubmit  — async (payload) => void; payload uses contract field names
 *  onCancel  — called when the user cancels editing
 * The parent should pass key={expense?._id ?? 'new'} so the form resets between records.
 */
export default function ExpenseForm({ expense, saving, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => initialValues(expense));
  const [errors, setErrors] = useState({});
  const isEdit = Boolean(expense);

  const set = (field) => (event) => {
    setValues((prev) => ({ ...prev, [field]: event.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const ok = await onSubmit({
      amount: Number(values.amount),
      type: INCOME_ENABLED ? values.type : 'expense',
      category: values.category,
      description: values.description.trim(),
      date: toIsoDate(values.date),
      paymentMethod: values.paymentMethod,
    });
    // Reset only after a successful create; edit mode is closed by the parent.
    if (ok && !isEdit) setValues(initialValues(null));
  }

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <h2 className="card__title">{isEdit ? 'Edit transaction' : 'Add transaction'}</h2>

      {INCOME_ENABLED && (
        <div className="segmented" role="radiogroup" aria-label="Type">
          {['expense', 'income'].map((type) => (
            <label key={type} className={`segmented__item${values.type === type ? ' is-active' : ''}`}>
              <input
                type="radio"
                name="type"
                value={type}
                checked={values.type === type}
                onChange={set('type')}
                disabled={saving}
              />
              {type === 'expense' ? 'Expense' : 'Income'}
            </label>
          ))}
        </div>
      )}

      <div className="field">
        <label htmlFor="amount">Amount (₹)</label>
        <input
          id="amount"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          placeholder="250.00"
          value={values.amount}
          onChange={set('amount')}
          disabled={saving}
          aria-invalid={Boolean(errors.amount)}
        />
        {errors.amount && <p className="field__error">{errors.amount}</p>}
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="category">Category</label>
          <select id="category" value={values.category} onChange={set('category')} disabled={saving}>
            {withCurrent(CATEGORIES, values.category).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {errors.category && <p className="field__error">{errors.category}</p>}
        </div>
        <div className="field">
          <label htmlFor="date">Date</label>
          <input id="date" type="date" value={values.date} onChange={set('date')} disabled={saving} />
          {errors.date && <p className="field__error">{errors.date}</p>}
        </div>
      </div>

      <div className="field">
        <label htmlFor="paymentMethod">Payment method</label>
        <select
          id="paymentMethod"
          value={values.paymentMethod}
          onChange={set('paymentMethod')}
          disabled={saving}
        >
          {withCurrent(PAYMENT_METHODS, values.paymentMethod).map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="description">Description</label>
        <input
          id="description"
          type="text"
          placeholder="Lunch"
          maxLength={MAX_DESCRIPTION_LENGTH + 50}
          value={values.description}
          onChange={set('description')}
          disabled={saving}
        />
        {errors.description && <p className="field__error">{errors.description}</p>}
      </div>

      <div className="form__actions">
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add transaction'}
        </button>
        {isEdit && (
          <button type="button" className="btn" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
