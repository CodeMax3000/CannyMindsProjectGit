const BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export function resolveFileUrl(path) {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  if (BASE.startsWith('http')) {
    return new URL(path, new URL(BASE).origin).toString();
  }
  return path;
}

export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const isForm = options.body instanceof FormData;
  if (!isForm && options.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${BASE}${path}`, { ...options, headers });
  if (response.status === 204) return null;

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const body = isJson ? await response.json() : null;
  if (!response.ok) {
    const error = new Error(body?.error?.message || response.statusText || 'Request failed');
    error.details = body?.error?.details;
    error.status = response.status;
    throw error;
  }
  return body?.data;
}
