/**
 * SpendSense AI — the ONLY module in the frontend that talks to the backend.
 * Components/pages must import { api } from this file and never call fetch().
 *
 * Contract (do not rename):
 *   Expense: _id, userId, amount, type, category, description, date,
 *            paymentMethod, createdAt, updatedAt
 *   Success envelope: { success: true, data }       (DELETE: { success: true, message })
 *   Error envelope:   { success: false, error: { code, message } }
 *
 * Config (public values only — never put secrets in client env):
 *   VITE_API_BASE_URL  e.g. http://localhost:5000/api  (already includes /api)
 *   VITE_USE_MOCK      "true" => use in-memory mock data matching the contract
<<<<<<< HEAD
<<<<<<< HEAD
 */

=======
=======
>>>>>>> origin/main
 *   VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
 *                      public Supabase settings. When both are set (and mock is off)
 *                      the app requires login and sends "Authorization: Bearer <token>".
 *                      NEVER put the service-role key here.
 */

import { createClient } from '@supabase/supabase-js';

<<<<<<< HEAD
>>>>>>> origin/main
=======
>>>>>>> origin/main
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(
  /\/+$/,
  ''
);
const USE_MOCK = String(import.meta.env.VITE_USE_MOCK).toLowerCase() === 'true';

const DEFAULT_TIMEOUT_MS = 15000;
const AI_TIMEOUT_MS = 45000;

/* ------------------------------------------------------------------ */
/* Errors                                                              */
/* ------------------------------------------------------------------ */

export class ApiError extends Error {
  constructor(code, message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

/* ------------------------------------------------------------------ */
<<<<<<< HEAD
<<<<<<< HEAD
=======
=======
>>>>>>> origin/main
/* Auth (Supabase) — only active in live mode with Supabase configured */
/* ------------------------------------------------------------------ */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** true => the UI shows a login screen and every request carries the access token. */
export const authRequired = !USE_MOCK && Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const supabase = authRequired ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const toUser = (user) => (user ? { id: user.id, email: user.email } : null);

function authError(error) {
  return new ApiError('AUTH_ERROR', error?.message || 'Authentication failed.', error?.status || 0);
}

async function getAccessToken() {
  if (!supabase) return null;
  // supabase-js refreshes an expiring token automatically here.
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || null;
}

let unauthorizedHandler = null;
let handlingUnauthorized = false;

/** App registers a callback that signs the user out when the API answers 401. */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

function notifyUnauthorized() {
  if (!authRequired || !unauthorizedHandler || handlingUnauthorized) return;
  handlingUnauthorized = true;
  Promise.resolve(unauthorizedHandler()).finally(() => {
    handlingUnauthorized = false;
  });
}

export const auth = {
  async getUser() {
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return toUser(data?.session?.user);
  },
  /** cb(user | null) on every sign-in / sign-out. Returns an unsubscribe function. */
  onChange(cb) {
    if (!supabase) return () => {};
    const { data } = supabase.auth.onAuthStateChange((_event, session) => cb(toUser(session?.user)));
    return () => data.subscription.unsubscribe();
  },
  async signIn(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw authError(error);
  },
  /** Resolves { needsConfirmation } — true when the project requires email confirmation. */
  async signUp(email, password) {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw authError(error);
    return { needsConfirmation: !data?.session };
  },
  async signOut() {
    if (supabase) await supabase.auth.signOut();
  },
};

/* ------------------------------------------------------------------ */
<<<<<<< HEAD
>>>>>>> origin/main
=======
>>>>>>> origin/main
/* Real HTTP layer                                                     */
/* ------------------------------------------------------------------ */

function buildUrl(path, query) {
  const qs = new URLSearchParams();
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') qs.set(key, String(value));
  });
  const suffix = qs.toString();
  return `${API_BASE_URL}${path}${suffix ? `?${suffix}` : ''}`;
}

/** Returns the parsed envelope. Throws ApiError for any failure. */
async function request(path, { method = 'GET', body, query, timeoutMs = DEFAULT_TIMEOUT_MS, raw = false } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

<<<<<<< HEAD
<<<<<<< HEAD
=======
=======
>>>>>>> origin/main
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = await getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;

<<<<<<< HEAD
>>>>>>> origin/main
=======
>>>>>>> origin/main
  let response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
<<<<<<< HEAD
<<<<<<< HEAD
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
=======
      headers,
>>>>>>> origin/main
=======
      headers,
>>>>>>> origin/main
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      throw new ApiError('TIMEOUT', 'The server took too long to respond. Please try again.');
    }
    throw new ApiError('NETWORK_ERROR', 'Cannot reach the server. Check that the backend is running.');
  } finally {
    clearTimeout(timer);
  }

  let payload = null;
  try {
    const text = await response.text();
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }

  // Error envelope: { success: false, error: { code, message } }
<<<<<<< HEAD
<<<<<<< HEAD
=======
  if (response.status === 401) notifyUnauthorized(); // token missing/expired -> back to login
>>>>>>> origin/main
=======
  if (response.status === 401) notifyUnauthorized(); // token missing/expired -> back to login
>>>>>>> origin/main
  if (!response.ok || (payload && payload.success === false)) {
    const code = payload?.error?.code || `HTTP_${response.status}`;
    const message = payload?.error?.message || `Request failed (${response.status}).`;
    throw new ApiError(code, message, response.status);
  }

  if (raw) return payload; // used only for /health, which has no envelope
  if (!payload || payload.success !== true) {
    throw new ApiError('INVALID_RESPONSE', 'The server returned an unexpected response.', response.status);
  }
  return payload;
}

/** Only contract fields the client is allowed to send. Server owns _id/userId/createdAt/updatedAt. */
function toExpenseBody(input) {
  const body = {
    amount: Number(input.amount),
    type: input.type,
    category: input.category,
    description: input.description,
    date: input.date,
    paymentMethod: input.paymentMethod,
  };
  Object.keys(body).forEach((k) => body[k] === undefined && delete body[k]);
  return body;
}

const liveApi = {
  async checkHealth() {
    return request('/health', { raw: true });
  },
  async listExpenses({ from, to, category } = {}) {
    return (await request('/expenses', { query: { from, to, category } })).data;
  },
  async getExpense(id) {
    return (await request(`/expenses/${encodeURIComponent(id)}`)).data;
  },
  async createExpense(input) {
    return (await request('/expenses', { method: 'POST', body: toExpenseBody(input) })).data;
  },
  async updateExpense(id, input) {
    return (
      await request(`/expenses/${encodeURIComponent(id)}`, { method: 'PUT', body: toExpenseBody(input) })
    ).data;
  },
  async deleteExpense(id) {
    // Contract: { success: true, message: "Deleted" } — no data key.
    const payload = await request(`/expenses/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return payload.message || 'Deleted';
  },
  async getAnalyticsSummary({ from, to } = {}) {
    return (await request('/analytics/summary', { query: { from, to } })).data;
  },
  /**
   * ASSUMPTION (contract does not define the request body): send only the period.
   * Backend computes the spending summary itself and passes it to the AI module.
   */
  async getAiInsights({ from, to } = {}) {
    const body = {};
    if (from) body.from = from;
    if (to) body.to = to;
    return (await request('/ai/insights', { method: 'POST', body, timeoutMs: AI_TIMEOUT_MS })).data;
  },
};

/* ------------------------------------------------------------------ */
/* Mock layer — same shapes as the real API (remove when backend lands) */
/* ------------------------------------------------------------------ */

const MOCK_USER_ID = 'demo-user';
const mockDelay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));
const mockId = (n) => `65f1a0000000000000${String(n).padStart(6, '0')}`;

function seedExpense(n, amount, type, category, description, date, paymentMethod) {
  return {
    _id: mockId(n),
    userId: MOCK_USER_ID,
    amount,
    type,
    category,
    description,
    date: `${date}T00:00:00.000Z`,
    paymentMethod,
    createdAt: `${date}T08:00:00.000Z`,
    updatedAt: `${date}T08:00:00.000Z`,
  };
}

let mockStore = [
  seedExpense(1, 250, 'expense', 'Food', 'Lunch', '2026-12-12', 'UPI'),
  seedExpense(2, 1200, 'expense', 'Transport', 'Cab to airport', '2026-12-10', 'Card'),
  seedExpense(3, 3499, 'expense', 'Shopping', 'Headphones', '2026-12-08', 'Card'),
  seedExpense(4, 1850, 'expense', 'Bills', 'Electricity bill', '2026-12-05', 'Net Banking'),
  seedExpense(5, 20000, 'income', 'Other', 'Freelance payment', '2026-12-03', 'Net Banking'),
  seedExpense(6, 640, 'expense', 'Entertainment', 'Movie night', '2026-12-02', 'UPI'),
  seedExpense(7, 980, 'expense', 'Food', 'Groceries', '2026-11-28', 'Cash'),
  seedExpense(8, 4500, 'expense', 'Education', 'Online course', '2026-11-20', 'Card'),
  seedExpense(9, 700, 'expense', 'Health', 'Pharmacy', '2026-11-15', 'UPI'),
  seedExpense(10, 18000, 'income', 'Other', 'Salary share', '2026-11-01', 'Net Banking'),
];
let mockCounter = mockStore.length;

const ymd = (iso) => String(iso).slice(0, 10);

function mockFilter({ from, to, category } = {}) {
  return mockStore.filter((e) => {
    const d = ymd(e.date);
    if (from && d < from) return false;
    if (to && d > to) return false;
    if (category && e.category !== category) return false;
    return true;
  });
}

function mockValidate(input) {
  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new ApiError('VALIDATION_ERROR', 'amount must be a positive number', 400);
  }
  if (input.type && !['expense', 'income'].includes(input.type)) {
    throw new ApiError('VALIDATION_ERROR', 'type must be "expense" or "income"', 400);
  }
  if (!input.category) throw new ApiError('VALIDATION_ERROR', 'category is required', 400);
  if (!input.date || Number.isNaN(Date.parse(input.date))) {
    throw new ApiError('VALIDATION_ERROR', 'date must be an ISO-8601 string', 400);
  }
}

function mockAnalytics(filters) {
  const rows = mockFilter({ from: filters.from, to: filters.to });
  const byCategory = {};
  const byMonth = {};
  let totalExpense = 0;
  let totalIncome = 0;
  rows.forEach((e) => {
    const month = ymd(e.date).slice(0, 7);
    byMonth[month] = byMonth[month] || { month, expense: 0, income: 0 };
    if (e.type === 'income') {
      totalIncome += e.amount;
      byMonth[month].income += e.amount;
    } else {
      totalExpense += e.amount;
      byMonth[month].expense += e.amount;
      byCategory[e.category] = (byCategory[e.category] || 0) + e.amount;
    }
  });
  return {
    totalExpense,
    totalIncome,
    balance: totalIncome - totalExpense,
    categoryBreakdown: Object.entries(byCategory)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount),
    monthlyTrend: Object.values(byMonth).sort((a, b) => a.month.localeCompare(b.month)),
  };
}

const mockApi = {
  async checkHealth() {
    await mockDelay(50);
    return { status: 'ok' };
  },
  async listExpenses(filters = {}) {
    await mockDelay();
    return mockFilter(filters).map((e) => ({ ...e }));
  },
  async getExpense(id) {
    await mockDelay();
    const found = mockStore.find((e) => e._id === id);
    if (!found) throw new ApiError('NOT_FOUND', 'Expense not found', 404);
    return { ...found };
  },
  async createExpense(input) {
    await mockDelay();
    const body = toExpenseBody(input);
    mockValidate(body);
    mockCounter += 1;
    const now = new Date().toISOString();
    const created = {
      _id: mockId(mockCounter),
      userId: MOCK_USER_ID,
      amount: body.amount,
      type: body.type || 'expense',
      category: body.category,
      description: body.description || '',
      date: body.date,
      paymentMethod: body.paymentMethod || 'Other',
      createdAt: now,
      updatedAt: now,
    };
    mockStore = [created, ...mockStore];
    return { ...created };
  },
  async updateExpense(id, input) {
    await mockDelay();
    const index = mockStore.findIndex((e) => e._id === id);
    if (index === -1) throw new ApiError('NOT_FOUND', 'Expense not found', 404);
    const body = toExpenseBody(input);
    mockValidate(body);
    const updated = { ...mockStore[index], ...body, updatedAt: new Date().toISOString() };
    mockStore = mockStore.map((e, i) => (i === index ? updated : e));
    return { ...updated };
  },
  async deleteExpense(id) {
    await mockDelay();
    if (!mockStore.some((e) => e._id === id)) throw new ApiError('NOT_FOUND', 'Expense not found', 404);
    mockStore = mockStore.filter((e) => e._id !== id);
    return 'Deleted';
  },
  async getAnalyticsSummary(filters = {}) {
    await mockDelay();
    return mockAnalytics(filters);
  },
  async getAiInsights({ from, to } = {}) {
    await mockDelay(900);
    const a = mockAnalytics({ from, to });
    const top = a.categoryBreakdown[0];
    const observations = [];
    const suggestions = [];
    if (top) {
      const share = a.totalExpense > 0 ? Math.round((top.amount / a.totalExpense) * 100) : 0;
      observations.push(`${top.category} is the largest spending category (${share}% of expenses).`);
      suggestions.push(`Review recurring ${top.category.toLowerCase()} purchases for savings.`);
    }
    suggestions.push('Set a monthly budget for non-essential categories.');
    return {
      summary: top
        ? `Mock insight: you spent ${a.totalExpense} in this period.`
        : 'Mock insight: no expenses in this period.',
      observations,
      suggestions,
      period: { from: from || '', to: to || '' },
    };
  },
};

/* ------------------------------------------------------------------ */

export const api = USE_MOCK ? mockApi : liveApi;
export const apiMode = USE_MOCK ? 'mock' : 'live';
