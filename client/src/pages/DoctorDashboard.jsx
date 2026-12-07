import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as doctorApi from '../api/doctor.js';
import { Layout } from '../components/Layout.jsx';

export default function DoctorDashboard() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const data = await doctorApi.fetchPatients();
        if (active) {
          setPatients(data.patients ?? []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load patients.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <Layout>
      <section className="card page-hero">
        <p className="eyebrow">Care team</p>
        <h1 className="page-title">Your patients</h1>
        <p className="chart-subtitle section-desc">
          Patients who linked your account can be viewed here (read-only reports).
        </p>
      </section>
      <section className="card">
        {loading ? (
          <p className="muted">Loading patients…</p>
        ) : error ? (
          <p className="field-error">{error}</p>
        ) : patients.length === 0 ? (
          <p className="muted">No patients have linked you yet.</p>
        ) : (
          <ul className="patient-list">
            {patients.map((p) => (
              <li key={p.id}>
                <Link to={`/doctor/patients/${p.id}`}>{p.name}</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Layout>
  );
}
