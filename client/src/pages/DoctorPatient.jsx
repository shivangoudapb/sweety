import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import * as doctorApi from '../api/doctor.js';
import { Layout } from '../components/Layout.jsx';
import { ReportCard } from '../components/ReportCard.jsx';
import { todayIso } from '../utils/dates.js';

export default function DoctorPatient() {
  const { patientId } = useParams();
  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [patientName, setPatientName] = useState('');
  const [reports, setReports] = useState({ daily: null, mtd: null, monthly: null });
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState({ daily: '', mtd: '', monthly: '' });

  useEffect(() => {
    doctorApi
      .fetchPatients()
      .then((data) => {
        const match = data.patients?.find((p) => String(p.id) === String(patientId));
        setPatientName(match?.name ?? `Patient #${patientId}`);
      })
      .catch(() => setPatientName(`Patient #${patientId}`));
  }, [patientId]);

  const loadReports = useCallback(async () => {
    setReportsLoading(true);
    setReportsError({ daily: '', mtd: '', monthly: '' });
    const types = [
      ['daily', 'daily'],
      ['month-to-date', 'mtd'],
      ['monthly', 'monthly'],
    ];
    const results = { daily: null, mtd: null, monthly: null };
    const errors = { daily: '', mtd: '', monthly: '' };

    await Promise.all(
      types.map(async ([apiType, key]) => {
        try {
          results[key] = await doctorApi.fetchPatientReport(patientId, apiType, selectedDate);
        } catch (err) {
          errors[key] = err.message || 'Failed to load report.';
        }
      }),
    );

    setReports(results);
    setReportsError(errors);
    setReportsLoading(false);
  }, [patientId, selectedDate]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const today = todayIso();

  return (
    <Layout>
      <p>
        <Link to="/doctor">← Back to patients</Link>
      </p>
      <section className="card date-card">
        <h1>{patientName}</h1>
        <label className="date-picker-label">
          Report date
          <input
            type="date"
            max={today}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
        </label>
      </section>
      <section className="reports-section">
        <h2>Reports</h2>
        <div className="reports-grid">
          <ReportCard
            report={reports.daily}
            loading={reportsLoading}
            error={reportsError.daily}
            onRetry={loadReports}
          />
          <ReportCard
            report={reports.mtd}
            loading={reportsLoading}
            error={reportsError.mtd}
            onRetry={loadReports}
          />
          <ReportCard
            report={reports.monthly}
            loading={reportsLoading}
            error={reportsError.monthly}
            onRetry={loadReports}
          />
        </div>
      </section>
    </Layout>
  );
}
