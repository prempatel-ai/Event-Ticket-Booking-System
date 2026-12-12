import { act, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { downloadText } from './download.js';
import { useAsync } from './useAsync.js';
import { useDebounce } from './useDebounce.js';
import { useMediaQuery } from './useMediaQuery.js';

describe('hooks and download helpers', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test('useAsync ignores stale responses and supports reload', async () => {
    let resolveFirst;
    let resolveSecond;
    let call = 0;
    const fn = () =>
      new Promise((res) => {
        call += 1;
        if (call === 1) resolveFirst = res;
        else resolveSecond = res;
      });

    const { result, rerender } = renderHook(({ dep }) => useAsync(fn, [dep]), {
      initialProps: { dep: 1 },
    });
    expect(result.current.loading).toBe(true);

    rerender({ dep: 2 });
    await act(async () => {
      resolveSecond('second');
    });
    expect(result.current.data).toBe('second');
    expect(result.current.loading).toBe(false);

    await act(async () => {
      resolveFirst('first-stale');
    });
    expect(result.current.data).toBe('second');

    act(() => {
      result.current.reload();
    });
    expect(result.current.loading).toBe(true);
  });

  test('useDebounce delays value updates', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ v }) => useDebounce(v, 250), {
      initialProps: { v: 'a' },
    });
    expect(result.current).toBe('a');
    rerender({ v: 'rock' });
    expect(result.current).toBe('a');
    act(() => {
      vi.advanceTimersByTime(249);
    });
    expect(result.current).toBe('a');
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe('rock');
  });

  test('useMediaQuery subscribes to matchMedia changes', () => {
    let listener = null;
    let matches = false;
    window.matchMedia = vi.fn(() => ({
      get matches() {
        return matches;
      },
      addEventListener: (_ev, fn) => {
        listener = fn;
      },
      removeEventListener: vi.fn(),
    }));

    function Probe() {
      return <span>{useMediaQuery('(min-width: 768px)') ? 'desktop' : 'mobile'}</span>;
    }
    render(<Probe />);
    expect(screen.getByText('mobile')).toBeInTheDocument();

    matches = true;
    act(() => {
      listener({ matches: true });
    });
    expect(screen.getByText('desktop')).toBeInTheDocument();
  });

  test('downloadText creates a Blob URL, clicks a temporary anchor, and revokes it', () => {
    const createObjectURL = vi.fn(() => 'blob:mock-url');
    const revokeObjectURL = vi.fn();
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadText('events.csv', 'Code,Name\nRN-4K7Q,Rock Night\n', 'text/csv');
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });
});
