import { apiFetch } from './apiFetch.js';

export function fetchReadings(date) {
  return apiFetch(`/readings?date=${encodeURIComponent(date)}`);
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
