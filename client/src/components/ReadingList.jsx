import { useState } from 'react';
import { ConfirmDialog } from './ConfirmDialog.jsx';

export function ReadingList({ readings, loading, error, onRetry, onEdit, onDelete }) {
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function confirmDelete() {
    if (!pendingDelete) {
      return;
    }
    setDeleting(true);
    try {
      await onDelete(pendingDelete.id);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="card">
      <div className="card-header-row">
        <h2>Readings</h2>
        <span className="badge">{readings.length} of 4 slots filled</span>
      </div>
      {error ? (
        <p className="field-error">
          {error}{' '}
          <button type="button" className="btn btn-text" onClick={onRetry}>
            Retry
          </button>
        </p>
      ) : null}
      {loading ? <p className="muted">Loading readings…</p> : null}
      {!loading && !error && readings.length === 0 ? (
        <p className="muted">No readings for this date yet. Add one below.</p>
      ) : null}
      <ul className="reading-list">
        {readings.map((r) => (
          <li key={r.id}>
            <div>
              <strong>{r.slotLabel}</strong>
              <span>{r.value} mg/dl</span>
            </div>
            <div className="row-actions">
              <button type="button" className="btn btn-text" onClick={() => onEdit(r)}>
                Edit
              </button>
              <button
                type="button"
                className="btn btn-text danger"
                onClick={() => setPendingDelete(r)}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete reading?"
        message={`Remove ${pendingDelete?.slotLabel} (${pendingDelete?.value} mg/dl)?`}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
      {deleting ? <p className="muted">Deleting…</p> : null}
    </section>
  );
}
