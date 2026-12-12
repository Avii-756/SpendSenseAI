import { Component, Suspense, lazy } from 'react';
import { Spinner } from './Feedback.jsx';

/**
 * PROPOSED hand-off to Person D (needs their agreement):
 *   client/src/charts/AnalyticsCharts.jsx — default export <AnalyticsCharts analytics={...} />
 *   where `analytics` is the exact GET /api/analytics/summary `data` object.
 *
 * import.meta.glob resolves at build time, so the app builds and runs even while that
 * file does not exist yet; once Person D adds it, charts appear with no change here.
 */
const modules = import.meta.glob('../charts/AnalyticsCharts.jsx');
const loadCharts = modules['../charts/AnalyticsCharts.jsx'];
const AnalyticsCharts = loadCharts ? lazy(loadCharts) : null;

// A bug in someone else's chart code must not blank the whole dashboard.
class ChartBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return <p className="muted">Charts failed to render. The rest of the dashboard is unaffected.</p>;
    }
    return this.props.children;
  }
}

export default function ChartsSlot({ analytics }) {
  if (!AnalyticsCharts) return null;
  return (
    <section className="card">
      <h2 className="card__title">Charts</h2>
      <ChartBoundary>
        <Suspense fallback={<Spinner label="Loading charts…" />}>
          <AnalyticsCharts analytics={analytics} />
        </Suspense>
      </ChartBoundary>
    </section>
  );
}
