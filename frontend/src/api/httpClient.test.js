import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ApiError } from './ApiError.js';
import { apiRequest, authApi, clearAuthSession, getAuthToken, setAuthSession } from './httpClient.js';

describe('httpClient and authApi', () => {
  beforeEach(() => {
    clearAuthSession();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    clearAuthSession();
  });

  test('attaches Bearer token and parses backend error envelope into ApiError', async () => {
    setAuthSession({ access: 'tok-123', user: { email: 'a@b.com' } });
    expect(getAuthToken()).toBe('tok-123');

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          code: 'validation_error',
          message: 'Invalid data',
          fields: { name: ['Required'] },
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    );

    await expect(apiRequest('/api/events')).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      code: 'validation_error',
      fields: { name: ['Required'] },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/events'),
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer tok-123' }),
      })
    );
  });

  test('authApi.login stores session and logout clears it', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({ access: 'jwt-abc', user: { id: 1, email: 'asha@example.com' } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    await authApi.login({ email: 'asha@example.com', password: 'secret' });
    expect(getAuthToken()).toBe('jwt-abc');

    authApi.logout();
    expect(getAuthToken()).toBe('');
  });
});
