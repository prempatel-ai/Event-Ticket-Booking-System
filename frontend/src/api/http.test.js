import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './ApiError.js';
import { http, setAuthHandlers } from './http.js';
import { clearSession, readSession, writeSession } from '../auth/sessionStorage.js';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('http client', () => {
  beforeEach(() => {
    localStorage.clear();
    setAuthHandlers({});
    vi.restoreAllMocks();
  });

  it('never sends Authorization header when auth is none even if a session exists', async () => {
    writeSession({
      access: 'stale-token',
      refresh: 'refresh-1',
      user: { id: 1, name: 'Asha', email: 'asha@example.com', is_staff: false },
    });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse([{ id: 1 }]));

    const res = await http('/api/events', { auth: 'none' });
    expect(res).toEqual([{ id: 1 }]);
    const [, init] = fetchSpy.mock.calls[0];
    expect(init.headers.Authorization).toBeUndefined();
  });

  it('attaches Bearer token when auth is required', async () => {
    writeSession({
      access: 'valid-token',
      refresh: 'refresh-1',
      user: { id: 1, name: 'Asha', email: 'asha@example.com', is_staff: false },
    });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse([]));

    await http('/api/bookings/me', { auth: 'required' });
    const [, init] = fetchSpy.mock.calls[0];
    expect(init.headers.Authorization).toBe('Bearer valid-token');
  });

  it('performs single-flight refresh on 401 invalid_token and retries concurrent requests', async () => {
    writeSession({
      access: 'expired-token',
      refresh: 'refresh-1',
      user: { id: 1, name: 'Asha', email: 'asha@example.com', is_staff: false },
    });
    let refreshCalls = 0;
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
      if (url === '/api/auth/refresh') {
        refreshCalls += 1;
        return jsonResponse({ access: 'fresh-token' }, 200);
      }
      if (init.headers.Authorization === 'Bearer expired-token') {
        return jsonResponse(
          { error: { code: 'invalid_token', message: 'Token expired.' } },
          401
        );
      }
      return jsonResponse({ ok: url }, 200);
    });

    const [a, b] = await Promise.all([
      http('/api/bookings/me', { auth: 'required' }),
      http('/api/events/1/book', { method: 'POST', body: { tickets: 1 }, auth: 'required' }),
    ]);

    expect(a).toEqual({ ok: '/api/bookings/me' });
    expect(b).toEqual({ ok: '/api/events/1/book' });
    expect(refreshCalls).toBe(1);
    expect(readSession().access).toBe('fresh-token');
    expect(fetchSpy).toHaveBeenCalledTimes(5);
  });

  it('clears session and invokes onAuthFailure when refresh fails', async () => {
    writeSession({
      access: 'expired-token',
      refresh: 'bad-refresh',
      user: { id: 1, name: 'Asha', email: 'asha@example.com', is_staff: false },
    });
    const onAuthFailure = vi.fn();
    setAuthHandlers({ onAuthFailure });
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url === '/api/auth/refresh') {
        return jsonResponse({ error: { code: 'invalid_token', message: 'Expired' } }, 401);
      }
      return jsonResponse({ error: { code: 'invalid_token', message: 'Expired' } }, 401);
    });

    await expect(http('/api/bookings/me', { auth: 'required' })).rejects.toBeInstanceOf(ApiError);
    expect(readSession()).toBeNull();
    expect(onAuthFailure).toHaveBeenCalledTimes(1);
    clearSession();
  });
});
