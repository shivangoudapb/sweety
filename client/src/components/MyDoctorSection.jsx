import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/apiFetch.js';
import * as meDoctorApi from '../api/meDoctor.js';

export function MyDoctorSection() {
  const [doctor, setDoctor] = useState(null);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await meDoctorApi.fetchMyDoctor();
      setDoctor(data.doctor);
    } catch (err) {
      setError(err.message || 'Could not load your doctor link.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleLink(e) {
    e.preventDefault();
    setFieldError('');
    setError('');
    setSaving(true);
    try {
      const data = await meDoctorApi.linkMyDoctor(email.trim());
      setDoctor(data.doctor);
      setEmail('');
    } catch (err) {
      if (err instanceof ApiError && err.field === 'doctorEmail') {
        setFieldError(err.message);
      } else {
        setError(err.message || 'Could not link doctor.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleRevoke() {
    setSaving(true);
    setError('');
    try {
      await meDoctorApi.unlinkMyDoctor();
      setDoctor(null);
    } catch (err) {
      setError(err.message || 'Could not remove doctor access.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card my-doctor-card">
      <h2>My doctor</h2>
      <p className="chart-subtitle">
        Share your reports with your doctor by entering their Sweety email. You can revoke access
        anytime.
      </p>
      {loading ? (
        <p className="muted">Loading…</p>
      ) : doctor ? (
        <div className="my-doctor-linked">
          <p>
            <strong>{doctor.name}</strong> ({doctor.email})
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={saving}
            onClick={handleRevoke}
          >
            Revoke access
          </button>
        </div>
      ) : (
        <form className="form-stack my-doctor-form" onSubmit={handleLink}>
          <label>
            Doctor&apos;s email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldError)}
            />
            {fieldError ? <span className="field-error">{fieldError}</span> : null}
          </label>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Linking…' : 'Grant access'}
          </button>
        </form>
      )}
      {error ? <p className="field-error banner-inline">{error}</p> : null}
    </section>
  );
}
