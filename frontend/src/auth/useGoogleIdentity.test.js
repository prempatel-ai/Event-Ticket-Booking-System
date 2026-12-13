import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetGoogleScriptLoader, useGoogleIdentity } from './useGoogleIdentity.js';

describe('useGoogleIdentity', () => {
  beforeEach(() => {
    resetGoogleScriptLoader();
    delete window.google;
    document.head.querySelectorAll('script[src*="accounts.google.com"]').forEach((s) => s.remove());
    vi.restoreAllMocks();
  });

  it('loads the GIS script once across multiple hook mounts', async () => {
    const { result, rerender } = renderHook(({ id }) => useGoogleIdentity(id), {
      initialProps: { id: 'client-123' },
    });
    rerender({ id: 'client-123' });

    const scripts = document.head.querySelectorAll('script[src="https://accounts.google.com/gsi/client"]');
    expect(scripts).toHaveLength(1);
    expect(scripts[0].async).toBe(true);

    window.google = { accounts: { id: { initialize: vi.fn(), renderButton: vi.fn() } } };
    scripts[0].dispatchEvent(new Event('load'));
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.failed).toBe(false);
  });

  it('sets failed=true when script fails to load', async () => {
    const { result } = renderHook(() => useGoogleIdentity('client-123'));
    const script = document.head.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    script.dispatchEvent(new Event('error'));
    await waitFor(() => expect(result.current.failed).toBe(true));
    expect(result.current.ready).toBe(false);
  });
});
