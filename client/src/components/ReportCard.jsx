import { formatRange } from '../utils/dates.js';

const TITLES = {
  daily: 'Daily',
  'month-to-date': 'Month to date',
  monthly: 'Monthly (previous month)',
};

function stat(label, value, suffix = '') {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value === null ? '—' : `${value}${suffix}`}</span>
    </div>
  );
}

export function ReportCard({ report, loading, error, onRetry }) {
  const title = report ? TITLES[report.type] : 'Report';

  return (
    <article className="card report-card">
      <h3>{title}</h3>
      {loading ? <p className="muted">Loading report…</p> : null}
      {error ? (
        <p className="field-error">
          {error}{' '}
          <button type="button" className="btn btn-text" onClick={onRetry}>
            Retry
          </button>
        </p>
      ) : null}
      {report && !loading && !error ? (
        <>
          <p className="report-range">{formatRange(report.range.from, report.range.to)}</p>
          {report.stats.count === 0 ? (
            <p className="muted">No readings for this period yet. Add one above.</p>
          ) : (
            <div className="stats-grid">
              {stat('Readings', report.stats.count)}
              {stat('Highest', report.stats.highest, ' mg/dl')}
              {stat('Lowest', report.stats.lowest, ' mg/dl')}
              {stat('Average', report.stats.average, ' mg/dl')}
            </div>
          )}
          {report.readings?.length > 0 ? (
            <ul className="reading-list compact">
              {report.readings.map((r) => (
                <li key={r.id}>
                  <span>{r.slotLabel}</span>
                  <span>{r.value} mg/dl</span>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
    </article>
  );
}
