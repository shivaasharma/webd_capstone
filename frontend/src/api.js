const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
let accessToken = null;
let refreshPromise = null;

export const setAccessToken = (token) => { accessToken = token; };
async function refresh() {
  if (!refreshPromise) refreshPromise = fetch(`${API}/auth/refresh`, { method: 'POST', credentials: 'include' })
    .then(async (res) => { const data = await res.json(); if (!res.ok) throw new Error(data.message || 'Session expired'); accessToken = data.accessToken; return data; })
    .finally(() => { refreshPromise = null; });
  return refreshPromise;
}

export async function request(path, options = {}, retry = true) {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && options.body) headers.set('Content-Type', 'application/json');
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  let response = await fetch(`${API}${path}`, { ...options, headers, credentials: 'include' });
  if (response.status === 401 && retry && !path.startsWith('/auth/')) {
    try { await refresh(); return request(path, options, false); } catch { accessToken = null; window.dispatchEvent(new Event('session-expired')); }
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
}

export async function authRequest(path, body) {
  const data = await request(path, { method: 'POST', body: JSON.stringify(body) }, false);
  setAccessToken(data.accessToken);
  return data;
}
