import env from '../config/env.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

let todayOverride = null;

/** @param {string | null | undefined} isoDate YYYY-MM-DD, or null/undefined to clear */
export function setTodayForTests(isoDate) {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('setTodayForTests is only for tests');
  }
  todayOverride = isoDate ?? null;
}

export function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function getToday() {
  if (todayOverride && process.env.NODE_ENV === 'test') {
    return todayOverride;
  }
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: env.appTimezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

export function isAfterToday(dateStr) {
  return dateStr > getToday();
}

export function compareDates(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function parseParts(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

export function startOfMonth(iso) {
  const { y, m } = parseParts(iso);
  return `${y}-${String(m).padStart(2, '0')}-01`;
}

export function lastDayOfMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function endOfMonth(iso) {
  const { y, m } = parseParts(iso);
  const last = lastDayOfMonth(y, m);
  return `${y}-${String(m).padStart(2, '0')}-${String(last).padStart(2, '0')}`;
}

export function previousMonthRange(selectedDate) {
  const { y, m } = parseParts(selectedDate);
  let prevYear = y;
  let prevMonth = m - 1;
  if (prevMonth === 0) {
    prevMonth = 12;
    prevYear -= 1;
  }
  const from = `${prevYear}-${String(prevMonth).padStart(2, '0')}-01`;
  const last = lastDayOfMonth(prevYear, prevMonth);
  const to = `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(last).padStart(2, '0')}`;
  return { from, to };
}

export function monthToDateRange(selectedDate) {
  return { from: startOfMonth(selectedDate), to: selectedDate };
}

export function dailyRange(selectedDate) {
  return { from: selectedDate, to: selectedDate };
}
