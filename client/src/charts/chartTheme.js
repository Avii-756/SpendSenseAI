// Shared palette so a category keeps the same color in every chart.
export const PALETTE = [
  "#0f766e", "#2563eb", "#d97706", "#7c3aed",
  "#dc2626", "#0891b2", "#65a30d", "#db2777",
];
export const OTHER_COLOR = "#94a3b8";
export const INCOME_COLOR = "#16a34a";
export const EXPENSE_COLOR = "#dc2626";

const cache = new Map();
export function colorFor(name) {
  if (name === "Other") return OTHER_COLOR;
  if (!cache.has(name)) cache.set(name, PALETTE[cache.size % PALETTE.length]);
  return cache.get(name);
}