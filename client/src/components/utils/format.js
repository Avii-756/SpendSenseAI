// Formatting + date helpers. Dates are stored as ISO-8601 (UTC midnight) and shown by
// their calendar day (UTC) so users in any timezone see the date they entered.

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

export function formatCurrency(value) {
  return Number.isFinite(value) ? inr.format(value) : '—';
}

export function formatDate(iso) {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return '—';
  return new Date(parsed).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** "2026-12-12T00:00:00.000Z" -> "2026-12-12" (value for <input type="date">) */
export function toInputDate(iso) {
  const day = String(iso || '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : '';
}

/** "2026-12-12" -> "2026-12-12T00:00:00.000Z" (ISO-8601 for the API) */
export function toIsoDate(inputDate) {
  return `${inputDate}T00:00:00.000Z`;
}

const pad = (n) => String(n).padStart(2, '0');

export function todayInput() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Current calendar month as { from: "YYYY-MM-01", to: "YYYY-MM-<last>" } */
export function currentMonthRange() {
  const d = new Date();
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const last = new Date(y, m, 0).getDate();
  return { from: `${y}-${pad(m)}-01`, to: `${y}-${pad(m)}-${pad(last)}` };
}

/** "2026-12" -> "Dec 2026" */
export function formatMonth(month) {
  const [y, m] = String(month).split('-').map(Number);
  if (!y || !m) return String(month);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Newest first, without mutating the input. */
export function sortByDateDesc(expenses) {
  return [...expenses].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}
