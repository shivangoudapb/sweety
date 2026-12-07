import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import * as readingsApi from '../api/readings.js';
import * as reportsApi from '../api/reports.js';
import { Layout } from '../components/Layout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { MyDoctorSection } from '../components/MyDoctorSection.jsx';
import { ReadingForm } from '../components/ReadingForm.jsx';
import { ReadingList } from '../components/ReadingList.jsx';
import { ReportCard } from '../components/ReportCard.jsx';
import { todayIso } from '../utils/dates.js';

const MonthlyReadingsChart = lazy(() =>
  import('../components/MonthlyReadingsChart.jsx').then((m) => ({
    default: m.MonthlyReadingsChart,
  })),
);

export default function Dashboard() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [readings, setReadings] = useState([]);
  const [readingsLoading, setReadingsLoading] = useState(true);
  const [readingsError, setReadingsError] = useState('');
  const [editing, setEditing] = useState(null);
  const [wakeNote, setWakeNote] = useState(false);

  const [reports, setReports] = useState({ daily: null, mtd: null, monthly: null });
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState({ daily: '', mtd: '', monthly: '' });
  const [chartRefreshKey, setChartRefreshKey] = useState(0);

  const loadReadings = useCallback(async () => {
    setReadingsLoading(true);
    setReadingsError('');
    try {
      const data = await readingsApi.fetchReadings(selectedDate);
      setReadings(data);
      setWakeNote(false);
    } catch (err) {
      setReadingsError(err.message || 'Failed to load readings.');
      if (err.message?.includes('waking up')) {
        setWakeNote(true);
      }
    } finally {
      setReadingsLoading(false);
    }
  }, [selectedDate]);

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
          results[key] = await reportsApi.fetchReport(apiType, selectedDate);
        } catch (err) {
          errors[key] = err.message || 'Failed to load report.';
        }
      }),
    );

    setReports(results);
    setReportsError(errors);
    setReportsLoading(false);
  }, [selectedDate]);

  const refreshAll = useCallback(() => {
    loadReadings();
    loadReports();
    setChartRefreshKey((k) => k + 1);
  }, [loadReadings, loadReports]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  async function handleSave(payload, id) {
    if (id) {
      await readingsApi.updateReading(id, payload);
    } else {
      await readingsApi.createReading(payload);
    }
    setEditing(null);
    refreshAll();
  }

  async function handleDelete(id) {
    await readingsApi.deleteReading(id);
    if (editing?.id === id) {
      setEditing(null);
    }
    refreshAll();
  }

  const today = todayIso();

  return (
    <Layout>
      {wakeNote ? (
        <div className="banner banner-info" role="status">
          The server may be waking up — first load can take up to a minute on free hosting.
        </div>
      ) : null}

      <section className="card date-card page-hero">
        <p className="eyebrow">Today&apos;s focus</p>
        <h1 className="page-title">Hello{user?.name ? `, ${user.name.split(' ')[0]}` : ''}</h1>
        <label className="date-picker-label">
          Date for readings &amp; reports
          <input
            type="date"
            max={today}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
        </label>
      </section>

      <div className="dashboard-grid">
        <ReadingList
          readings={readings}
          loading={readingsLoading}
          error={readingsError}
          onRetry={loadReadings}
          onEdit={setEditing}
          onDelete={handleDelete}
        />
        <ReadingForm
          selectedDate={selectedDate}
          editing={editing}
          onSaved={handleSave}
          onCancelEdit={() => setEditing(null)}
        />
      </div>

      <Suspense
        fallback={
          <section className="card chart-card">
            <p className="muted" role="status">
              Loading chart…
            </p>
          </section>
        }
      >
        <MonthlyReadingsChart key={chartRefreshKey} selectedDate={selectedDate} />
      </Suspense>

      <MyDoctorSection />

      <section className="reports-section">
        <div className="section-head">
          <h2 className="section-title">Reports</h2>
          <p className="section-desc">Summaries for the date you selected above.</p>
        </div>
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
