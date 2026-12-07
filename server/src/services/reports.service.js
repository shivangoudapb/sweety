import { getDailyReadings, getReadingStats } from '../queries/reports.js';
import {
  dailyRange,
  getToday,
  isAfterToday,
  isValidDateString,
  monthToDateRange,
  previousMonthRange,
} from '../utils/dates.js';
import { getOrSetReport } from '../cache/reportCache.js';
import { AppError } from '../utils/errors.js';

const REPORT_TYPES = {
  daily: { type: 'daily', range: dailyRange },
  'month-to-date': { type: 'month-to-date', range: monthToDateRange },
  monthly: { type: 'monthly', range: previousMonthRange },
};

function parseReportDate(dateParam) {
  const selectedDate = dateParam?.trim() || getToday();
  if (!isValidDateString(selectedDate)) {
    throw new AppError('Please provide a valid date.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      field: 'date',
    });
  }
  if (isAfterToday(selectedDate)) {
    throw new AppError('Date cannot be in the future.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      field: 'date',
    });
  }
  return selectedDate;
}

async function buildReport(userId, reportKey, selectedDate) {
  const config = REPORT_TYPES[reportKey];
  const range = config.range(selectedDate);
  const stats = await getReadingStats(userId, range.from, range.to);

  const report = {
    type: config.type,
    selectedDate,
    range,
    stats,
    readings: [],
  };

  if (reportKey === 'daily') {
    report.readings = await getDailyReadings(userId, selectedDate);
  }

  return report;
}

async function getCachedReport(userId, reportKey, dateParam) {
  const selectedDate = parseReportDate(dateParam);
  return getOrSetReport(userId, reportKey, selectedDate, () =>
    buildReport(userId, reportKey, selectedDate),
  );
}

export function getDailyReport(userId, dateParam) {
  return getCachedReport(userId, 'daily', dateParam);
}

export function getMonthToDateReport(userId, dateParam) {
  return getCachedReport(userId, 'month-to-date', dateParam);
}

export function getMonthlyReport(userId, dateParam) {
  return getCachedReport(userId, 'monthly', dateParam);
}
