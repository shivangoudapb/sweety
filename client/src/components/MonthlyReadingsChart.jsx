import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchReadingsRange } from '../api/readings.js';
import { CHART_SLOT_KEYS, hasAnyChartValue, readingsToChartPoints } from '../utils/chartData.js';
import { formatDisplayDate } from '../utils/dates.js';
import { monthBoundsFromIso } from '../utils/monthBounds.js';
import { SLOTS } from '../utils/slots.js';

const LINE_COLORS = {
  morning: '#0d6b5c',
  after_breakfast: '#3d8f7a',
  after_lunch: '#c17f3a',
  after_dinner: '#6b5b8c',
};

const slotLabelByKey = Object.fromEntries(SLOTS.map((s) => [s.key, s.label]));

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) {
    return null;
  }
  const withValues = payload.filter((entry) => entry.value != null);
  if (!withValues.length) {
    return null;
  }
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-title">{label}</p>
      <ul>
        {withValues.map((entry) => (
          <li key={entry.dataKey}>
            <span style={{ color: entry.color }}>{slotLabelByKey[entry.dataKey]}</span>:{' '}
            {entry.value} mg/dl
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MonthlyReadingsChart({ selectedDate }) {
  const bounds = useMemo(() => monthBoundsFromIso(selectedDate), [selectedDate]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [readings, setReadings] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await fetchReadingsRange({
        from: bounds.from,
        to: bounds.to,
        limit: 200,
      });
      setReadings(data);
    } catch (err) {
      setReadings([]);
      setError(err.message || 'Failed to load chart data.');
    } finally {
      setLoading(false);
    }
  }, [bounds.from, bounds.to]);

  useEffect(() => {
    load();
  }, [load]);

  const points = useMemo(() => readingsToChartPoints(readings, bounds), [readings, bounds]);
  const hasData = hasAnyChartValue(points);

  const monthTitle = formatDisplayDate(bounds.from).replace(/^\d+\s/, '');

  return (
    <section className="card chart-card" aria-labelledby="month-chart-heading">
      <div className="chart-card-header">
        <div>
          <h2 id="month-chart-heading">Month at a glance</h2>
          <p className="chart-subtitle" id="month-chart-desc">
            Line chart for {monthTitle}. Each line is one daily time slot (mg/dl).
          </p>
        </div>
        {error ? (
          <button type="button" className="btn btn-secondary btn-sm" onClick={load}>
            Retry
          </button>
        ) : null}
      </div>

      {loading ? (
        <p className="muted" role="status">
          Loading chart…
        </p>
      ) : error ? (
        <p className="error-text" role="alert">
          {error}
        </p>
      ) : !hasData ? (
        <p className="muted chart-empty" role="status">
          No readings this month yet. Log a value above to see trends here.
        </p>
      ) : (
        <div
          className="chart-plot"
          role="img"
          aria-label={`Glucose line chart for ${monthTitle}`}
          aria-describedby="month-chart-desc"
        >
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={points} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="dateLabel"
                tick={{ fontSize: 11 }}
                interval="preserveStartEnd"
                minTickGap={24}
              />
              <YAxis
                domain={[40, 600]}
                tick={{ fontSize: 11 }}
                label={{
                  value: 'mg/dl',
                  angle: -90,
                  position: 'insideLeft',
                  style: { fontSize: 11 },
                }}
              />
              <Tooltip content={<ChartTooltip />} />
              <Legend formatter={(value) => slotLabelByKey[value] ?? value} />
              {CHART_SLOT_KEYS.map((key) => (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  name={key}
                  stroke={LINE_COLORS[key]}
                  strokeWidth={2}
                  dot={{ r: 2 }}
                  connectNulls
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
