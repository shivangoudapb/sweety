import { apiFetch } from './apiFetch.js';

export function fetchReport(type, date) {
  const q = date ? `?date=${encodeURIComponent(date)}` : '';
  return apiFetch(`/reports/${type}${q}`);
}
