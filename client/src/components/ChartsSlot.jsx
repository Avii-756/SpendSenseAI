import { Component, Suspense, lazy } from 'react';
import { Spinner } from './Feedback.jsx';

/**
 * Hand-off to Person D: client/src/charts/AnalyticsDashboard.jsx (default export).
 * Props it takes (defined by Person D):
 *   fetchAnalytics({ from, to }) -> Promise   (we pass api.getAnalyticsSummary)
 *   from, to        "YYYY-MM-DD" or ""
 *   currency        default "INR"
 *   showIncome      boolean
 *
 * import.meta.glob is resolved at build time, so the app still builds and runs if that
 * file is ever missing; the dashboard then falls back to the built-in summary.
 */
const modules = import.meta.glob('../charts/AnalyticsDashboard.jsx');
const loadDashboard = modules['../charts/AnalyticsDashboard.jsx'];
const AnalyticsDashboard = loadDashboard ? lazy(loadDashboard) : null;

export const chartsAvailable = Boolean(AnalyticsDashboard);

// A bug in someone else's chart code must not blank the whole dashboard.
class ChartBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <section className="card">
          <p className="muted">Charts failed to render. The rest of the dashboard is unaffected.</p>
        </section>
      );
    }
    return this.props.children;
  }
}

export default function ChartsSlot(props) {
  if (!AnalyticsDashboard) return null;
  return (
    <ChartBoundary>
      <Suspense fallback={<Spinner label="Loading charts…" />}>
        <AnalyticsDashboard {...props} />
      </Suspense>
    </ChartBoundary>
  );
}
