// Centralized UI constants. Category list comes from the integration guide (Section 4).
export const CATEGORIES = [
  'Food',
  'Transport',
  'Shopping',
  'Bills',
  'Education',
  'Entertainment',
  'Health',
  'Other',
];

// UI-only choices; the contract only shows "UPI" as an example value.
export const PAYMENT_METHODS = ['UPI', 'Cash', 'Card', 'Net Banking', 'Other'];

export const TYPES = ['expense', 'income'];

// Income scope is undecided. Set VITE_ENABLE_INCOME=false to hide all income UI.
export const INCOME_ENABLED =
  String(import.meta.env.VITE_ENABLE_INCOME ?? 'true').toLowerCase() !== 'false';

export const MAX_DESCRIPTION_LENGTH = 200;

// Visual only: colour per category (falls back to grey for unknown categories).
export const CATEGORY_COLORS = {
  Food: '#e8833a',
  Transport: '#3b82c4',
  Shopping: '#b855a8',
  Bills: '#d4a017',
  Education: '#6558c9',
  Entertainment: '#e0527a',
  Health: '#2e9e6b',
  Other: '#7c8a86',
};
export const categoryColor = (category) => CATEGORY_COLORS[category] || '#7c8a86';
