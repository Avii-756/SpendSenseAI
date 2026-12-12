# SpendSense AI — AI Contract (Person C)

Version 1.0 · Owner: Person C · Consumer: Person B (`POST /api/ai/insights`)

Gemini is called **only from the backend** (`server/`). Never import `aiService.js` from React.

## 1. Interface (send this to Person B before coding)

```js
const { generateExpenseInsights } = require('../services/aiService');

// async function generateExpenseInsights(spendingSummary, period, options?) -> AiInsight
const insights = await generateExpenseInsights(spendingSummary, { from: '2026-12-01', to: '2026-12-31' });
```

There is also `generateExpenseInsightsDetailed(...)`, which returns
`{ insights, source: 'gemini' | 'fallback' | 'empty', reason? }` so the route can tell whether the
answer is a fallback (`reason` is one of the error codes in section 4).

### Input: `spendingSummary` (same shape as `GET /api/analytics/summary` data)

```json
{
  "totalExpense": 12500,
  "totalIncome": 20000,
  "balance": 7500,
  "categoryBreakdown": [{ "category": "Food", "amount": 3200 }],
  "monthlyTrend": [{ "month": "2026-12", "expense": 12500, "income": 20000 }]
}
```

- Required: `totalExpense` (number >= 0). `categoryBreakdown` may be empty.
- Optional: `totalIncome`, `balance`, `monthlyTrend`. If income is out of scope, simply omit them.
- Any other field (`userId`, `description`, `_id`, `paymentMethod`, ...) is **dropped** before the prompt is built.
- Limits: 20 categories, 24 trend points, category names cut to 50 characters, control characters removed.

### Input: `period`

`{ "from": "YYYY-MM-DD", "to": "YYYY-MM-DD" }` — real dates, `from <= to`.

### Output: AI response (exact contract)

```json
{
  "summary": "Short factual summary.",
  "observations": ["Food is the largest spending category."],
  "suggestions": ["Review recurring non-essential purchases."],
  "period": { "from": "2026-12-01", "to": "2026-12-31" }
}
```

- `period` is always the requested period (copied by the server, never trusted from the model).
- Max 6 observations and 5 suggestions; extra keys are removed.
- Person B wraps it as `{ "success": true, "data": <AiInsight> }`.

## 2. Safety rules enforced in code

1. Prompt says: use only supplied numbers, never invent transactions, say "not enough data" when unsure.
2. Gemini is asked for JSON only (`responseMimeType: application/json`); output is parsed and validated.
3. **Grounding guard:** any number >= 100 in the text must exist in the input (or be a rounded version). Otherwise the response is rejected and the fallback is used. Disable with `AI_STRICT_GROUNDING=false`.
4. Category names are treated as data; the prompt tells the model to ignore instructions inside them.
5. The API key is read from `process.env.GEMINI_API_KEY`, never logged, and redacted from error messages.

## 3. Empty history

If `totalExpense` is 0 and there are no categories, no Gemini call is made. The response is
`"No expenses were recorded between <from> and <to>."` with a suggestion to add expenses (`source: 'empty'`).

## 4. Errors and fallbacks

| Situation | Behaviour | `reason` (detailed API) |
|---|---|---|
| Bad `period` or summary shape | **Throws** `AiServiceError` `INVALID_INPUT` (Person B should return HTTP 400) | n/a |
| `GEMINI_API_KEY` missing | Fallback response | `MISSING_API_KEY` |
| Key rejected (401/403) | Fallback | `AI_AUTH_FAILED` |
| Timeout (`AI_TIMEOUT_MS`, default 15000) | Fallback | `AI_TIMEOUT` |
| Rate limit (429) | Fallback | `AI_RATE_LIMITED` |
| 5xx / unavailable / network error | Fallback | `AI_UNAVAILABLE` |
| Invalid JSON, wrong shape, ungrounded figures | Fallback | `AI_BAD_RESPONSE` |

A fallback is built only from the input: total, the largest category and its share, plus a short
note explaining that AI insights are unavailable. It still matches the response contract.

## 5. Example route for Person B (reference only, not committed by Person C)

```js
const { generateExpenseInsightsDetailed, AiServiceError } = require('../services/aiService');

router.post('/ai/insights', async (req, res) => {
  try {
    const { from, to } = req.body;
    const summary = await analyticsService.getSummary(req.user.id, from, to); // Person B's code
    const { insights } = await generateExpenseInsightsDetailed(summary, { from, to });
    res.json({ success: true, data: insights });
  } catch (err) {
    if (err instanceof AiServiceError && err.code === 'INVALID_INPUT') {
      return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: err.message } });
    }
    res.status(500).json({ success: false, error: { code: 'AI_ERROR', message: 'Could not generate insights' } });
  }
});
```

## 6. Handoff checklist

**Files created**
- `server/src/services/aiService.js`
- `server/src/services/prompts/expenseInsightsPrompt.js`
- `server/src/validators/aiInsightValidator.js` (coordinate with B)
- `docs/AI_CONTRACT.md`
- `server/.env.example`
- `server/tests/aiService.test.js`, `server/tests/fixtures/spendingSummary.sample.json`, `server/tests/fixtures/aiResponse.sample.json`

**Dependency added:** `@google/genai` (official Google Gen AI SDK; Node.js 20+ required, 22+ recommended)

**Setup / run**
```bash
cd server
npm install @google/genai
cp .env.example .env        # then put your real key in .env (never commit it)
node --test tests/aiService.test.js
```
Optional script for `server/package.json`: `"test:ai": "node --test tests/aiService.test.js"`.
Make sure `.env` and `node_modules` are in `.gitignore`.

**Environment variables (names only):** `GEMINI_API_KEY`, `GEMINI_MODEL` (optional), `AI_TIMEOUT_MS` (optional), `AI_STRICT_GROUNDING` (optional)

**Tests performed:** 16 mocked tests (success, fenced JSON, period override, data minimization, empty history, missing key, malformed JSON, wrong shape, ungrounded numbers, timeout, 429, 503, 403 with key redaction, invalid input, sanitizer, error classification). All pass with no network and no real key.

**Known limitations**
- Live Gemini access has **not** been tested; it needs a valid local key. Run one real request before demoing.
- Default model is `gemini-3.5-flash`. Model names change; check Google's model list and set `GEMINI_MODEL` if needed.
- The code is CommonJS (`require`). If the team uses ES modules, change the imports/exports to `import`/`export`.
- The grounding guard is deliberately strict: a model answer that adds up figures itself will be replaced by the fallback.
- No automatic retry; one failed call returns a fallback.
- Amounts are plain numbers with no currency symbol.
