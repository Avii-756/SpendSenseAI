'use strict';

/**
 * aiService.js
 * Owner: Person C
 *
 * Server-side only. Never import this from React.
 *
 * Public API (agreed with Person B):
 *   generateExpenseInsights(spendingSummary, period, options?)          -> AI response object
 *   generateExpenseInsightsDetailed(spendingSummary, period, options?)  -> { insights, source, reason? }
 *
 * Behaviour:
 *  - Invalid input (bad period / summary shape)  -> throws AiServiceError('INVALID_INPUT')
 *  - Empty history                               -> local response, Gemini NOT called
 *  - Missing key, timeout, rate limit, API error,
 *    malformed / ungrounded output               -> safe fallback (never throws)
 */

const {
  SYSTEM_INSTRUCTION,
  buildExpenseInsightsPrompt,
} = require('./prompts/expenseInsightsPrompt');
const {
  validatePeriod,
  sanitizeSpendingSummary,
  parseModelJson,
  validateAiInsight,
  findUngroundedNumbers,
} = require('../validators/aiInsightValidator');

const DEFAULT_MODEL = 'gemini-3.5-flash'; // override with GEMINI_MODEL in server/.env
const DEFAULT_TIMEOUT_MS = 15000;
const MAX_OUTPUT_TOKENS = 2048;

class AiServiceError extends Error {
  /**
   * @param {string} code  INVALID_INPUT | MISSING_API_KEY | AI_AUTH_FAILED | AI_TIMEOUT |
   *                       AI_RATE_LIMITED | AI_UNAVAILABLE | AI_BAD_RESPONSE
   */
  constructor(code, message) {
    super(message);
    this.name = 'AiServiceError';
    this.code = code;
  }
}

let cachedClient = { key: null, client: null };

function getClient(apiKey) {
  if (cachedClient.client && cachedClient.key === apiKey) return cachedClient.client;
  // Lazy require so tests (with a mock client) work even without the SDK installed.
  // eslint-disable-next-line global-require
  const { GoogleGenAI } = require('@google/genai');
  cachedClient = { key: apiKey, client: new GoogleGenAI({ apiKey }) };
  return cachedClient.client;
}

function redact(message, apiKey) {
  let msg = String(message || '');
  if (apiKey) msg = msg.split(apiKey).join('[REDACTED]');
  return msg.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]');
}

function classifyError(err) {
  if (err instanceof AiServiceError) return err.code;
  const status = Number(err && (err.status || err.code || (err.error && err.error.code)));
  const text = `${(err && err.name) || ''} ${(err && err.message) || ''}`.toUpperCase();

  if (err && err.name === 'AbortError') return 'AI_TIMEOUT';
  if (status === 429 || text.includes('RESOURCE_EXHAUSTED') || text.includes('RATE LIMIT') || text.includes('QUOTA')) {
    return 'AI_RATE_LIMITED';
  }
  if (status === 401 || status === 403 || text.includes('API KEY') || text.includes('PERMISSION_DENIED')) {
    return 'AI_AUTH_FAILED';
  }
  if (status >= 500 || text.includes('UNAVAILABLE') || text.includes('DEADLINE')) {
    return 'AI_UNAVAILABLE';
  }
  if (text.includes('TIMEOUT') || text.includes('TIMED OUT')) return 'AI_TIMEOUT';
  return 'AI_UNAVAILABLE';
}

const FALLBACK_NOTE = {
  EMPTY: null,
  MISSING_API_KEY: 'AI insights are not configured on the server yet.',
  AI_AUTH_FAILED: 'AI insights are unavailable because the server API key was rejected.',
  AI_TIMEOUT: 'AI insights took too long to generate.',
  AI_RATE_LIMITED: 'AI insights are temporarily rate limited. Please try again shortly.',
  AI_UNAVAILABLE: 'AI insights are temporarily unavailable.',
  AI_BAD_RESPONSE: 'AI insights could not be generated reliably this time.',
};

function fmt(n) {
  return Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

/**
 * Build a contract-shaped response using only local, grounded facts.
 * @param {object|null} summary sanitized summary (null if unavailable)
 */
function buildFallbackInsights(summary, period, reason) {
  const observations = [];
  const suggestions = [];
  let text;

  const isEmpty =
    !summary || (summary.totalExpense === 0 && summary.categoryBreakdown.length === 0);

  if (isEmpty) {
    text = `No expenses were recorded between ${period.from} and ${period.to}.`;
    suggestions.push('Add your expenses to see insights for this period.');
  } else {
    text = `Total expenses between ${period.from} and ${period.to} were ${fmt(summary.totalExpense)}.`;
    const top = [...summary.categoryBreakdown].sort((a, b) => b.amount - a.amount)[0];
    if (top && summary.totalExpense > 0) {
      const pct = Math.round((top.amount / summary.totalExpense) * 1000) / 10;
      observations.push(
        `${top.category} is the largest spending category at ${fmt(top.amount)} (${pct}% of total expenses).`
      );
    }
    suggestions.push('Review your largest category to see if any spending can be adjusted.');
  }

  const note = FALLBACK_NOTE[reason];
  if (note) text = `${text} ${note}`;

  return { summary: text, observations, suggestions, period: { from: period.from, to: period.to } };
}

async function callGemini({ client, model, prompt, timeoutMs }) {
  const controller = new AbortController();
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new AiServiceError('AI_TIMEOUT', `Gemini did not respond within ${timeoutMs}ms`));
    }, timeoutMs);
  });

  try {
    const response = await Promise.race([
      client.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          temperature: 0.2,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          abortSignal: controller.signal,
        },
      }),
      timeout,
    ]);
    return response && response.text;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * @param {object} spendingSummary  Analytics-shaped summary (see docs/AI_CONTRACT.md)
 * @param {{from: string, to: string}} period
 * @param {object} [options]
 * @param {object} [options.client]        inject a mock/real client (tests)
 * @param {string} [options.apiKey]        defaults to process.env.GEMINI_API_KEY
 * @param {string} [options.model]         defaults to process.env.GEMINI_MODEL or DEFAULT_MODEL
 * @param {number} [options.timeoutMs]     defaults to process.env.AI_TIMEOUT_MS or 15000
 * @param {boolean} [options.strictGrounding] defaults to env AI_STRICT_GROUNDING !== 'false'
 * @param {object} [options.logger]        defaults to console
 * @returns {Promise<{insights: object, source: 'gemini'|'fallback'|'empty', reason?: string}>}
 */
async function generateExpenseInsightsDetailed(spendingSummary, period, options = {}) {
  const logger = options.logger || console;

  const periodCheck = validatePeriod(period);
  if (!periodCheck.ok) throw new AiServiceError('INVALID_INPUT', periodCheck.errors.join('; '));
  const summaryCheck = sanitizeSpendingSummary(spendingSummary);
  if (!summaryCheck.ok) throw new AiServiceError('INVALID_INPUT', summaryCheck.errors.join('; '));

  const cleanPeriod = periodCheck.value;
  const summary = summaryCheck.value;

  // Empty history: answer locally, no API call.
  if (summary.totalExpense === 0 && summary.categoryBreakdown.length === 0) {
    return {
      insights: buildFallbackInsights(summary, cleanPeriod, 'EMPTY'),
      source: 'empty',
    };
  }

  const apiKey = options.apiKey !== undefined ? options.apiKey : process.env.GEMINI_API_KEY;
  const usingInjectedClient = Boolean(options.client);

  const fail = (reason, detail) => {
    logger.warn(`[aiService] fallback used (${reason}): ${redact(detail, apiKey)}`);
    return {
      insights: buildFallbackInsights(summary, cleanPeriod, reason),
      source: 'fallback',
      reason,
    };
  };

  if (!usingInjectedClient && (!apiKey || !String(apiKey).trim())) {
    return fail('MISSING_API_KEY', 'GEMINI_API_KEY is not set');
  }

  const model = options.model || process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const timeoutMs = Number(options.timeoutMs || process.env.AI_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS;
  const strict =
    options.strictGrounding !== undefined
      ? options.strictGrounding
      : process.env.AI_STRICT_GROUNDING !== 'false';

  try {
    const client = options.client || getClient(apiKey);
    const prompt = buildExpenseInsightsPrompt(summary, cleanPeriod);
    const text = await callGemini({ client, model, prompt, timeoutMs });

    const parsed = parseModelJson(text);
    if (!parsed.ok) return fail('AI_BAD_RESPONSE', parsed.error);

    // Never trust the model for the period: always echo the requested one.
    const candidate =
      parsed.value && typeof parsed.value === 'object' && !Array.isArray(parsed.value)
        ? { ...parsed.value, period: cleanPeriod }
        : parsed.value;

    const checked = validateAiInsight(candidate);
    if (!checked.ok) return fail('AI_BAD_RESPONSE', checked.errors.join('; '));

    if (strict) {
      const ungrounded = findUngroundedNumbers(checked.value, summary, cleanPeriod);
      if (ungrounded.length) {
        return fail('AI_BAD_RESPONSE', `ungrounded figures in output: ${ungrounded.join(', ')}`);
      }
    }

    return { insights: checked.value, source: 'gemini' };
  } catch (err) {
    return fail(classifyError(err), err && err.message);
  }
}

/** Main function for Person B. Returns the AI response contract object. */
async function generateExpenseInsights(spendingSummary, period, options) {
  const { insights } = await generateExpenseInsightsDetailed(spendingSummary, period, options);
  return insights;
}

module.exports = {
  generateExpenseInsights,
  generateExpenseInsightsDetailed,
  AiServiceError,
  // exported for tests
  buildFallbackInsights,
  classifyError,
};
