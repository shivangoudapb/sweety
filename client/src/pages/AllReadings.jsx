import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchReadingsPage } from '../api/readings.js';
import { Layout } from '../components/Layout.jsx';

export default function AllReadings() {
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data, pagination: meta } = await fetchReadingsPage({ page, limit });
      setReadings(data ?? []);
      setPagination(meta ?? { page, limit, total: 0, totalPages: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load readings.');
    } finally {
      setLoading(false);
    }
  }, [page, limit]);

  useEffect(() => {
    load();
  }, [load]);

  const totalPages = pagination.totalPages || 0;
  const displayPage = totalPages === 0 ? 0 : pagination.page;

  return (
    <Layout>
      <section className="card page-hero">
        <p className="eyebrow">History</p>
        <div className="card-header-row">
          <h1 className="page-title page-title--compact">All readings</h1>
          <Link to="/" className="btn btn-text">
            ← Dashboard
          </Link>
        </div>
        <p className="muted section-desc">
          Paginated list (newest dates first). The API defaults to 20 readings per page.
        </p>
      </section>
      <section className="card">
        {error ? (
          <p className="field-error">
            {error}{' '}
            <button type="button" className="btn btn-text" onClick={load}>
              Retry
            </button>
          </p>
        ) : null}
        {loading ? <p className="muted">Loading…</p> : null}
        {!loading && !error && readings.length === 0 ? (
          <p className="muted">No readings yet. Add some from the dashboard.</p>
        ) : null}
        <ul className="reading-list">
          {readings.map((r) => (
            <li key={r.id}>
              <span>
                <strong>{r.date}</strong> · {r.slotLabel}
              </span>
              <span>{r.value} mg/dl</span>
            </li>
          ))}
        </ul>
        <div className="pagination-bar">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={loading || page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </button>
          <span className="pagination-status" aria-live="polite">
            Page {displayPage} of {totalPages} ({pagination.total} total)
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={loading || totalPages === 0 || page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </section>
    </Layout>
  );
}
