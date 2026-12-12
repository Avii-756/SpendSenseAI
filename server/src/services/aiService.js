import { env } from "../config/env.js";

const GEMINI_MODEL = "gemini-2.5-flash";
const REQUEST_TIMEOUT_MS = 20000;

function makeFallbackInsights(spendingSummary, period) {
  const observations = [];

  if (spendingSummary.transactionCount === 0) {
    observations.push("There are no transactions recorded for this period.");
  } else {
    observations.push(
      `${spendingSummary.transactionCount} transactions were recorded during this period.`
    );

    if (spendingSummary.topCategory) {
      observations.push(
        `${spendingSummary.topCategory.category} is the largest expense category in this period.`
      );
    }

    if (spendingSummary.totalIncome > 0 || spendingSummary.totalExpense > 0) {
      observations.push(
        `Recorded income is ${spendingSummary.totalIncome.toFixed(2)} and recorded expenses are ${spendingSummary.totalExpense.toFixed(2)}.`
      );
    }
  }

  return {
    summary: "A basic summary is shown because AI insights are temporarily unavailable.",
    observations,
    suggestions: [
      "Review the category breakdown and check whether any non-essential spending can be reduced.",
      "Continue recording income and expenses consistently to make future insights more useful."
    ],
    period
  };
}

function parseModelJson(text) {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  return JSON.parse(cleaned);
}

function validateInsights(value, period) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;

  const isStringArray = (items) =>
    Array.isArray(items) &&
    items.length <= 6 &&
    items.every((item) => typeof item === "string" && item.trim().length > 0);

  if (
    typeof value.summary !== "string" ||
    !value.summary.trim() ||
    value.summary.length > 700 ||
    !isStringArray(value.observations) ||
    !isStringArray(value.suggestions)
  ) {
    return null;
  }

  return {
    summary: value.summary.trim(),
    observations: value.observations.map((item) => item.trim()),
    suggestions: value.suggestions.map((item) => item.trim()),
    period
  };
}

async function generateInsights(spendingSummary, period) {
  const fallback = makeFallbackInsights(spendingSummary, period);

  if (!env.geminiApiKey) return fallback;

  const prompt = `
You are SpendSense AI, a careful personal-finance assistant.
Use only the structured data below. Do not invent transactions, causes, budgets,
currency symbols, or financial facts. Amounts are in the user's configured
currency, but no currency code was provided, so do not name a currency.
Give practical, non-judgmental observations and modest suggestions.
Do not present yourself as a financial adviser or recommend investments.

Return ONLY valid JSON with exactly these keys:
{
  "summary": "A concise factual summary.",
  "observations": ["One factual observation."],
  "suggestions": ["One practical suggestion."]
}
Use 1-3 observations and 1-3 suggestions. Keep each item concise.

Period: ${period.from} to ${period.to}
Structured spending data:
${JSON.stringify(spendingSummary)}
`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": env.geminiApiKey
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.3,
            maxOutputTokens: 700
          }
        }),
        signal: controller.signal
      }
    );

    if (!response.ok) return fallback;

    const result = await response.json();
    const modelText = result?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();

    if (!modelText) return fallback;

    const parsed = parseModelJson(modelText);
    return validateInsights(parsed, period) || fallback;
  } catch {
    return fallback;
  } finally {
    clearTimeout(timeout);
  }
}

export { generateInsights };
