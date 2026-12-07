import { apiFetch } from './apiFetch.js';

export function fetchPatients() {
  return apiFetch('/doctor/patients');
}

export function fetchPatientReport(patientId, type, date) {
  const params = date ? `?date=${encodeURIComponent(date)}` : '';
  return apiFetch(`/doctor/patients/${patientId}/reports/${type}${params}`);
}
