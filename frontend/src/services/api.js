// All backend calls and the saved login session.
const KEY = 'bookswap.session';

// Production uses Fly.io; local development uses Vite proxy.
export const API_URL =
  (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export const getSession = () => JSON.parse(localStorage.getItem(KEY));
export const saveSession = (session) => localStorage.setItem(KEY, JSON.stringify(session));
export const clearSession = () => localStorage.removeItem(KEY);

// Single API client: attaches the token and handles errors.
export async function api(path, { method = 'GET', body } = {}) {
  const token = getSession()?.token;
  const isForm = body instanceof FormData;

  const response = await fetch(`${API_URL}/api${path}`, {
    method,
    headers: {
      ...(body && !isForm && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: isForm ? body : body && JSON.stringify(body),
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));

  // An expired session signs the user out.
  if (response.status === 401 && token) {
    clearSession();
    window.location.reload();
  }

  if (!response.ok) throw new Error(data.error ?? 'The server could not be reached');
  return data;
}

