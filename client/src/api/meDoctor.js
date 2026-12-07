import { apiFetch } from './apiFetch.js';

export function fetchMyDoctor() {
  return apiFetch('/me/doctor');
}

export function linkMyDoctor(doctorEmail) {
  return apiFetch('/me/doctor', {
    method: 'PUT',
    body: JSON.stringify({ doctorEmail }),
  });
}

export function unlinkMyDoctor() {
  return apiFetch('/me/doctor', { method: 'DELETE' });
}
