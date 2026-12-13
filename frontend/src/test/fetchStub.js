import { vi } from 'vitest';

/** Create a JSON Response for fetch stubs. */
export function jsonResponse(body, status = 200) {
  if (status === 204) return new Response(null, { status: 204 });
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Stub globalThis.fetch with a handler `(url, init) => Response | { status, body }`.
 * Returns the spy so tests can assert request URLs, methods, and headers.
 */
export function installFetchStub(handler) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init = {}) => {
    const out = await handler(String(url), init);
    if (out instanceof Response) return out;
    return jsonResponse(out?.body ?? null, out?.status ?? 200);
  });
}
