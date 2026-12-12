const { generateExpenseInsightsDetailed } = require('../src/services/aiService');
const summary = require('../tests/fixtures/spendingSummary.sample.json');

generateExpenseInsightsDetailed(summary, { from: '2026-12-01', to: '2026-12-31' })
  .then((r) => console.log(JSON.stringify(r, null, 2)));