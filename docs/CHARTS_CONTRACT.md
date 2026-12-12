# SpendSense AI — Charts & Analytics Contract (Person D)

## Components

### `AnalyticsDashboard`
Import:
```jsx
import AnalyticsDashboard from "./charts/AnalyticsDashboard";
```

Props:
- `fetchAnalytics({ from, to })`: async function using Person A's shared API service.
- `from`, `to`: optional date strings (`YYYY-MM-DD`).
- `currency`: ISO currency code; defaults to `INR`.
- `useMockData`: use the included fixture while the backend endpoint is unavailable.
- `showIncome`: set to `false` if income tracking is excluded.

The API function may return either the analytics object or the standard envelope:
`{ success: true, data: ANALYTICS_OBJECT }`.

### `CategoryBreakdownChart`
Props: `data` (array of `{ category, amount }`), optional `currency`.

### `MonthlyTrendChart`
Props: `data` (array of `{ month, expense, income }`), optional `currency` and `showIncome`.

## Exact backend data shape

```json
{
  "totalExpense": 12500,
  "totalIncome": 20000,
  "balance": 7500,
  "categoryBreakdown": [{ "category": "Food", "amount": 3200 }],
  "monthlyTrend": [{ "month": "2026-12", "expense": 12500, "income": 20000 }]
}
```

Endpoint owned by Person B:
`GET /api/analytics/summary?from=&to=`

Do not create another API base URL or calculate analytics from a separate expenses collection.

## Integration example

Person A should connect their existing API service and pass a function into the dashboard:

```jsx
import AnalyticsDashboard from "./charts/AnalyticsDashboard";
import { getAnalyticsSummary } from "../services/api"; // Replace with Person A's actual export.

function DashboardPage() {
  return (
    <AnalyticsDashboard
      fetchAnalytics={({ from, to }) =>
        getAnalyticsSummary({ from, to })
      }
      from="2026-12-01"
      to="2026-12-31"
      currency="INR"
    />
  );
}
```

The service import and function name above are examples only. Use the actual shared API service export from Person A. The chart module deliberately does not hardcode an API URL.

For local UI development before the endpoint is ready:
```jsx
<AnalyticsDashboard useMockData />
```

## Dependency

Install Recharts in the client application:
```bash
cd client
npm install recharts
```

## Run and verify

Run the application using the existing project scripts, for example:
```bash
npm run dev
```

Checklist:
- [ ] Dashboard loads with the shared analytics API service.
- [ ] Category amounts match `categoryBreakdown`.
- [ ] Monthly expense/income values match `monthlyTrend`.
- [ ] INR values are formatted for display.
- [ ] Empty category data displays a helpful message.
- [ ] Empty monthly data displays a helpful message.
- [ ] Zero values do not crash the page.
- [ ] API errors show a retry action.
- [ ] Layout remains usable on mobile widths.
- [ ] Income series/card can be disabled consistently with `showIncome={false}`.

## Integration note

The implementation is prepared against the supplied contract and mock fixture. It has not been verified against Person B's live endpoint or Person A's actual API service export.
