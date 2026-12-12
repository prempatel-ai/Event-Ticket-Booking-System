import { ApiError } from './ApiError.js';

export const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
export const IS_LIVE = import.meta.env.VITE_API_MODE === 'live';

const TOKEN_KEY = 'eventhub_access_token';
const USER_KEY = 'eventhub_user';

export function getAuthToken() {
  return typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) || '' : '';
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
    throw new ApiError(
      res.status,
      data?.code || 'request_failed',
      data?.message || data?.detail || `Request failed (${res.status})`,
      data?.fields || {}
    );
  }

  return data;
}

export const authApi = {
  async login({ email, password }) {
    if (!IS_LIVE) {
      const session = {
        access: 'mock-jwt-token',
        user: { id: 1, name: email.split('@')[0] || 'Asha Kapoor', email },
      };
      setAuthSession(session);
      return session;
    }
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthSession({ access: data.access, user: data.user });
    return data;
  },
  async register({ name, email, password }) {
    if (!IS_LIVE) {
      const session = {
        access: 'mock-jwt-token',
        user: { id: 1, name: name || 'New User', email },
      };
      setAuthSession(session);
      return session;
    }
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setAuthSession({ access: data.access, user: data.user });
    return data;
  },
  logout: clearAuthSession,
};
