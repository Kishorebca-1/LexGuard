const rawBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const API_BASE = rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`;

export function getToken() {
  return localStorage.getItem('lexguard_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('lexguard_token', token);
  else localStorage.removeItem('lexguard_token');
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (options.rawResponse) {
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Request failed (${res.status})`);
    }
    return res;
  }

  let data;
  try {
    data = await res.json();
  } catch {
    if (res.ok) {
      throw new Error('The API returned an invalid response. Check VITE_API_URL and ensure the backend is running.');
    }
    data = {};
  }

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}
