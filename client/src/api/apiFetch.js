const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(message, { field, status } = {}) {
    super(message);
    this.name = 'ApiError';
    this.field = field;
    this.status = status;
  }
}

let onUnauthorized = () => {};

export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('sweety_token');
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 90_000);

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new ApiError(
        'The server is taking longer than usual. It may be waking up — please wait and try again.',
      );
    }
    throw new ApiError('Could not reach the server. Check your connection and try again.');
  } finally {
    clearTimeout(timeout);
  }

  if (response.status === 204) {
    return null;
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

  return body.data;
}
