import { apiFetch } from './apiFetch.js';
import { apiFetchEnvelope } from './apiEnvelope.js';

export function fetchReadings(date) {
  return apiFetch(`/readings?date=${encodeURIComponent(date)}`);
}

export function fetchReadingsPage({ page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  return apiFetchEnvelope(`/readings?${params}`);
}

export function fetchReadingsRange({ from, to, limit = 200, page = 1 } = {}) {
  const params = new URLSearchParams({
    from,
    to,
    page: String(page),
    limit: String(limit),
  });
  return apiFetchEnvelope(`/readings?${params}`);
}

export function createReading(payload) {
  return apiFetch('/readings', { method: 'POST', body: JSON.stringify(payload) });
}

export function updateReading(id, payload) {
  return apiFetch(`/readings/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
}

export function deleteReading(id) {
  return apiFetch(`/readings/${id}`, { method: 'DELETE' });
}
