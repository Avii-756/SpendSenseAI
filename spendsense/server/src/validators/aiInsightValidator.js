'use strict';

/**
 * aiInsightValidator.js
 * Owner: Person C (coordinate with Person B before changing).
 *
 * Responsibilities:
 *  - validatePeriod():            checks { from, to } as YYYY-MM-DD
 *  - sanitizeSpendingSummary():   keeps ONLY the minimum fields Gemini needs
 *  - parseModelJson():            safely parses the model's text into JSON
 *  - validateAiInsight():         enforces the AI response contract
 *  - findUngroundedNumbers():     flags large figures not present in the input
 */

const MAX_CATEGORIES = 20;
const MAX_TREND_POINTS = 24;
const MAX_CATEGORY_LENGTH = 50;
const MAX_SUMMARY_LENGTH = 600;
const MAX_ITEM_LENGTH = 300;
const MAX_OBSERVATIONS = 6;
const MAX_SUGGESTIONS = 5;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function isRealIsoDate(str) {
  if (typeof str !== 'string' || !ISO_DATE.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
  );
}

/** Remove control characters and trim; category names are user-supplied text. */
function cleanLabel(value, max = MAX_CATEGORY_LENGTH) {
  if (typeof value !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

/**
 * @param {{from: string, to: string}} period
 * @returns {{ok: boolean, errors: string[], value?: {from: string, to: string}}}
 */
function validatePeriod(period) {
  const errors = [];
  if (!isPlainObject(period)) {
    return { ok: false, errors: ['period must be an object { from, to }'] };
  }
  if (!isRealIsoDate(period.from)) errors.push('period.from must be a valid YYYY-MM-DD date');
  if (!isRealIsoDate(period.to)) errors.push('period.to must be a valid YYYY-MM-DD date');
  if (errors.length === 0 && period.from > period.to) {
    errors.push('period.from must not be after period.to');
  }
  if (errors.length) return { ok: false, errors };
  return { ok: true, errors: [], value: { from: period.from, to: period.to } };
}

/**
 * Keep only: totalExpense, totalIncome?, balance?, categoryBreakdown[], monthlyTrend[]?
 * Everything else (userId, descriptions, ids, payment methods...) is dropped.
 *
 * Input matches the shared "Analytics data" contract.
 */
function sanitizeSpendingSummary(raw) {
  const errors = [];
  if (!isPlainObject(raw)) {
    return { ok: false, errors: ['spendingSummary must be an object'] };
  }

  if (!isFiniteNumber(raw.totalExpense) || raw.totalExpense < 0) {
    errors.push('totalExpense must be a non-negative number');
  }

  const categories = [];
  if (raw.categoryBreakdown === undefined || raw.categoryBreakdown === null) {
    // treated as empty
  } else if (!Array.isArray(raw.categoryBreakdown)) {
    errors.push('categoryBreakdown must be an array');
  } else {
    raw.categoryBreakdown.slice(0, MAX_CATEGORIES).forEach((row, i) => {
      const category = isPlainObject(row) ? cleanLabel(row.category) : '';
      if (!category) {
        errors.push(`categoryBreakdown[${i}].category must be a non-empty string`);
      } else if (!isFiniteNumber(row.amount) || row.amount < 0) {
        errors.push(`categoryBreakdown[${i}].amount must be a non-negative number`);
      } else {
        categories.push({ category, amount: row.amount });
      }
    });
  }

  const value = { totalExpense: raw.totalExpense, categoryBreakdown: categories };

  if (raw.totalIncome !== undefined) {
    if (!isFiniteNumber(raw.totalIncome) || raw.totalIncome < 0) {
      errors.push('totalIncome must be a non-negative number when provided');
    } else {
      value.totalIncome = raw.totalIncome;
    }
  }
  if (raw.balance !== undefined) {
    if (!isFiniteNumber(raw.balance)) {
      errors.push('balance must be a number when provided');
    } else {
      value.balance = raw.balance;
    }
  }

  if (raw.monthlyTrend !== undefined && raw.monthlyTrend !== null) {
    if (!Array.isArray(raw.monthlyTrend)) {
      errors.push('monthlyTrend must be an array when provided');
    } else {
      const trend = [];
      raw.monthlyTrend.slice(0, MAX_TREND_POINTS).forEach((row, i) => {
        if (!isPlainObject(row) || !ISO_MONTH.test(row.month) || !isFiniteNumber(row.expense)) {
          errors.push(`monthlyTrend[${i}] must have month (YYYY-MM) and numeric expense`);
          return;
        }
        const point = { month: row.month, expense: row.expense };
        if (isFiniteNumber(row.income)) point.income = row.income;
        trend.push(point);
      });
      if (trend.length) value.monthlyTrend = trend;
    }
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, errors: [], value };
}

/** Strip optional ```json fences and parse. Never throws. */
function parseModelJson(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { ok: false, error: 'Model returned an empty response' };
  }
  let cleaned = text.trim();
  const fenced = cleaned.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) cleaned = fenced[1].trim();
  try {
    return { ok: true, value: JSON.parse(cleaned) };
  } catch (e) {
    return { ok: false, error: 'Model returned invalid JSON' };
  }
}

function cleanStringList(list, maxItems, label, errors) {
  if (!Array.isArray(list)) {
    errors.push(`${label} must be an array of strings`);
    return [];
  }
  const out = [];
  list.forEach((item, i) => {
    if (typeof item !== 'string' || !item.trim()) {
      errors.push(`${label}[${i}] must be a non-empty string`);
    } else if (out.length < maxItems) {
      out.push(item.trim().slice(0, MAX_ITEM_LENGTH));
    }
  });
  return out;
}

/**
 * Enforce the AI response contract:
 * { summary: string, observations: string[], suggestions: string[], period: {from, to} }
 * Extra keys are dropped. Returns a clean object when valid.
 */
function validateAiInsight(candidate) {
  const errors = [];
  if (!isPlainObject(candidate)) {
    return { ok: false, errors: ['AI response must be a JSON object'] };
  }

  let summary = '';
  if (typeof candidate.summary !== 'string' || !candidate.summary.trim()) {
    errors.push('summary must be a non-empty string');
  } else {
    summary = candidate.summary.trim().slice(0, MAX_SUMMARY_LENGTH);
  }

  const observations = cleanStringList(candidate.observations, MAX_OBSERVATIONS, 'observations', errors);
  const suggestions = cleanStringList(candidate.suggestions, MAX_SUGGESTIONS, 'suggestions', errors);

  const periodCheck = validatePeriod(candidate.period);
  if (!periodCheck.ok) errors.push(...periodCheck.errors);

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    errors: [],
    value: { summary, observations, suggestions, period: periodCheck.value },
  };
}

/** Collect every numeric value present in the (sanitized) input. */
function collectAllowedNumbers(summary, period) {
  const nums = new Set();
  const add = (n) => {
    if (isFiniteNumber(n)) {
      nums.add(Math.abs(n));
      nums.add(Math.round(Math.abs(n)));
    }
  };
  add(summary.totalExpense);
  add(summary.totalIncome);
  add(summary.balance);
  (summary.categoryBreakdown || []).forEach((c) => add(c.amount));
  (summary.monthlyTrend || []).forEach((m) => {
    add(m.expense);
    add(m.income);
    (m.month || '').split('-').forEach((p) => add(Number(p)));
  });
  [period.from, period.to].forEach((d) => d.split('-').forEach((p) => add(Number(p))));
  return nums;
}

/**
 * Anti-hallucination guard: any number >= 100 in the model's text must exist in the
 * input (or be a rounded version of one). Small numbers (percentages, counts, days)
 * are ignored. Returns the list of ungrounded numbers (empty = OK).
 */
function findUngroundedNumbers(insight, summary, period) {
  const allowed = collectAllowedNumbers(summary, period);
  const text = [insight.summary, ...insight.observations, ...insight.suggestions].join(' ');
  const matches = text.match(/\d[\d,]*(?:\.\d+)?/g) || [];
  const bad = [];
  matches.forEach((m) => {
    const n = Number(m.replace(/,/g, ''));
    if (!Number.isFinite(n) || n < 100) return;
    if (!allowed.has(n) && !allowed.has(Math.round(n))) bad.push(m);
  });
  return bad;
}

module.exports = {
  validatePeriod,
  sanitizeSpendingSummary,
  parseModelJson,
  validateAiInsight,
  findUngroundedNumbers,
  isRealIsoDate,
  cleanLabel,
};
