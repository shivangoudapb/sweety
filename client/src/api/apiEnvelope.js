import { ApiError } from './apiFetch.js';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

let onUnauthorized = () => {};

export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

export async function apiFetchEnvelope(path, options = {}) {
  const token = localStorage.getItem('sweety_token');
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (response.status === 204) {
    return { data: null, pagination: undefined };
  }

  const body = await response.json().catch(() => ({}));

  if (response.status === 401) {
    onUnauthorized();
    throw new ApiError(body.error?.message || 'Unauthorized.', { status: 401 });
  }

  if (!response.ok) {
    throw new ApiError(body.error?.message || 'Something went wrong.', {
      field: body.error?.field,
      status: response.status,
    });
  }

  return { data: body.data, pagination: body.pagination };
}
