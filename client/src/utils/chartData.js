import { SLOTS } from './slots.js';

const SLOT_KEYS = SLOTS.map((s) => s.key);

/** Walk inclusive ISO dates from `from` through `to`. */
export function eachIsoDate(from, to) {
  const out = [];
  const [y0, m0, d0] = from.split('-').map(Number);
  const [y1, m1, d1] = to.split('-').map(Number);
  const end = Date.UTC(y1, m1 - 1, d1);
  const cursor = new Date(Date.UTC(y0, m0 - 1, d0));
  while (cursor.getTime() <= end) {
    const iso = cursor.toISOString().slice(0, 10);
    out.push(iso);
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return out;
}

function shortDayLabel(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

/**
 * Pivot readings into one row per day for Recharts (one numeric key per slot).
 * Missing slots and days without data use null so lines can use connectNulls.
 */
export function readingsToChartPoints(readings, { from, to }) {
  const byDate = new Map();
  for (const r of readings) {
    if (!byDate.has(r.date)) {
      byDate.set(r.date, {});
    }
    byDate.get(r.date)[r.slot] = Number(r.value);
  }

  return eachIsoDate(from, to).map((iso) => {
    const row = byDate.get(iso) ?? {};
    const point = {
      iso,
      dateLabel: shortDayLabel(iso),
    };
    for (const key of SLOT_KEYS) {
      point[key] = row[key] ?? null;
    }
    return point;
  });
}

export function hasAnyChartValue(points) {
  return points.some((p) => SLOT_KEYS.some((key) => p[key] != null));
}

export { SLOT_KEYS as CHART_SLOT_KEYS };
