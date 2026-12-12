import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';
import { Spinner, ErrorBanner } from './Feedback.jsx';
import Icon from './Icons.jsx';

/**
 * Props: range — { from, to } ("YYYY-MM-DD"). Results are cleared when the range changes
 * so insights never describe a different period than the one on screen.
 * Gemini is called by the backend only; this component just calls POST /api/ai/insights.
 */
export default function AiInsightsPanel({ range }) {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const requestId = useRef(0);

  useEffect(() => {
    requestId.current += 1; // invalidate any in-flight request
    setInsights(null);
    setError(null);
    setLoading(false);
  }, [range.from, range.to]);

  async function generate() {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getAiInsights({ from: range.from, to: range.to });
      if (id === requestId.current) setInsights(data);
    } catch (err) {
      if (id === requestId.current) setError(err);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  const observations = insights?.observations ?? [];
  const suggestions = insights?.suggestions ?? [];

  return (
    <section className="card card--ai">
      <div className="card__head">
        <h2 className="card__title card__title--icon">
          <span className="title-icon">
            <Icon name="sparkles" size={16} />
          </span>
          AI insights
        </h2>
        <button type="button" className="btn btn--primary" onClick={generate} disabled={loading}>
          {loading ? 'Generating…' : insights ? 'Regenerate' : 'Generate insights'}
        </button>
      </div>

      {loading && <Spinner label="Analysing your spending…" />}
      <ErrorBanner error={error} onRetry={generate} />

      {!loading && !error && !insights && (
        <p className="muted">Get a short summary and money-saving suggestions for the selected period.</p>
      )}

      {insights && !loading && (
        <div className="insights">
          <p className="insights__summary">{insights.summary}</p>
          {observations.length > 0 && (
            <>
              <h3>Observations</h3>
              <ul>
                {observations.map((text, i) => (
                  <li key={i}>{text}</li>
                ))}
              </ul>
            </>
          )}
          {suggestions.length > 0 && (
            <>
              <h3>Suggestions</h3>
              <ul>
                {suggestions.map((text, i) => (
                  <li key={i}>{text}</li>
                ))}
              </ul>
            </>
          )}
          {insights.period && (insights.period.from || insights.period.to) && (
            <p className="muted insights__period">
              Period: {insights.period.from || '…'} to {insights.period.to || '…'}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
