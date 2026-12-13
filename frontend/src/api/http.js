import { clearSession, readSession, writeSession } from '../auth/sessionStorage.js';
import { ApiError } from './ApiError.js';

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? 'https://event-ticket-booking-system-l4fh.onrender.com' : '');

/** Resolve a relative API path (such as an image or photo URL) against API_BASE. */
export function apiUrl(path) {
  if (typeof path !== 'string' || !path) return '';
  return path.startsWith('http') ? path : `${API_BASE}${path}`;
}
let authHandlers = {};
let refreshInFlight = null;

/** Subscribe AuthProvider callbacks for session refresh and forced logout. */
export function setAuthHandlers(handlers = {}) {
  authHandlers = handlers;
}

async function parseBody(res) {
  if (res.status === 204) return null;
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function toApiError(status, payload) {
  const err = payload?.error;
  if (err) {
    return new ApiError(status, err.code || 'api_error', err.message || 'Request failed.', err.fields || {});
  }
  return new ApiError(status, 'http_error', `Request failed with status ${status}`);
}

async function performRefresh() {
  const current = readSession();
  if (!current?.refresh) return null;
  const res = await fetch(`${API_BASE}/api/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: current.refresh }),
  });
  const data = await parseBody(res);
  if (!res.ok || !data?.access) return null;
  const next = { ...current, access: data.access, refresh: data.refresh ?? current.refresh };
  writeSession(next);
  authHandlers.onSessionChange?.(next);
  return next.access;
}

function refreshSingleFlight() {
  if (!refreshInFlight) {
    refreshInFlight = performRefresh().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

function buildInit(method, body, headers, signal, token) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const merged = { ...headers };
  if (body !== undefined && !isForm) merged['Content-Type'] = 'application/json';
  if (token) merged.Authorization = `Bearer ${token}`;
  return {
    method,
    headers: merged,
    signal,
    ...(body !== undefined ? { body: isForm ? body : JSON.stringify(body) } : {}),
  };
}

/**
 * Shared HTTP client for user & auth endpoints.
 * Public calls (`auth: 'none'`) never send Authorization headers.
 * Protected calls (`auth: 'required'`) attach Bearer token and single-flight refresh on 401 invalid_token.
 */
export async function http(path, { method = 'GET', body, auth = 'none', headers = {}, signal } = {}) {
  const token = auth === 'required' ? readSession()?.access : null;
  if (auth === 'required' && !token) {
    throw new ApiError(401, 'not_authenticated', 'Please sign in to continue.');
  }
  const res = await fetch(`${API_BASE}${path}`, buildInit(method, body, headers, signal, token));
  const payload = await parseBody(res);
  if (res.ok) return payload;
  const apiError = toApiError(res.status, payload);
  if (auth === 'required' && res.status === 401 && apiError.code === 'invalid_token') {
    const fresh = await refreshSingleFlight();
    if (fresh) {
      const retryRes = await fetch(`${API_BASE}${path}`, buildInit(method, body, headers, signal, fresh));
      const retryPayload = await parseBody(retryRes);
      if (retryRes.ok) return retryPayload;
      throw toApiError(retryRes.status, retryPayload);
    }
    clearSession();
    authHandlers.onAuthFailure?.();
  }
  throw apiError;
}
