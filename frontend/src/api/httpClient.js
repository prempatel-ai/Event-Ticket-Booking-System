import { readSession } from '../auth/sessionStorage.js';
import { ApiError } from './ApiError.js';

export const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';
export const IS_LIVE = import.meta.env.MODE !== 'test' && import.meta.env.VITE_API_MODE === 'live';

const TOKEN_KEY = 'eventhub_access_token';
const USER_KEY = 'eventhub_user';

export function getAuthToken() {
  if (typeof localStorage === 'undefined') return '';
  return readSession()?.access || localStorage.getItem(TOKEN_KEY) || '';
}

export function getStoredUser() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuthSession({ access, user }) {
  if (typeof localStorage === 'undefined') return;
  if (access) localStorage.setItem(TOKEN_KEY, access);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/**
 * Shared HTTP client for Django REST API endpoints.
 * Parses backend error envelopes into `ApiError`.
 */
export async function apiRequest(path, options = {}) {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const errObj = data?.error && typeof data.error === 'object' ? data.error : data;
    const fields = errObj?.fields || errObj?.details || {};
    const firstFieldMsg = Object.values(fields).flat().find(Boolean);
    const message =
      firstFieldMsg ||
      errObj?.message ||
      data?.detail ||
      `Request failed (${res.status})`;
    throw new ApiError(
      res.status,
      errObj?.code || 'request_failed',
      String(message),
      fields
    );
  }

  return data;
}

export const authApi = {
  async login({ email, password }) {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthSession({ access: data.access, user: data.user });
    return data;
  },
  async register({ name, email, password }) {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setAuthSession({ access: data.access, user: data.user });
    return data;
  },
  logout: clearAuthSession,
};
