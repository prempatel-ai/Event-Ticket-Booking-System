import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Run an async loader on dependency changes, ignoring stale responses.
 * @template T
 * @param {() => Promise<T>} fn
 * @param {unknown[]} deps
 * @returns {{ data: T | null, loading: boolean, error: unknown, reload: () => void }}
 */
export function useAsync(fn, deps) {
  const [state, setState] = useState({ data: null, error: null, doneKey: '' });
  const [tick, setTick] = useState(0);
  const seqRef = useRef(0);
  const depKey = `${deps.map((d) => String(d)).join('|')}|${tick}`;

  const reload = useCallback(() => {
    setTick((t) => t + 1);
  }, []);

  useEffect(() => {
    const seq = ++seqRef.current;
    let promise;
    try {
      promise = Promise.resolve(fn());
    } catch (err) {
      promise = Promise.reject(err);
    }
    promise.then(
      (data) => {
        if (seq === seqRef.current) setState({ data, error: null, doneKey: depKey });
      },
      (error) => {
        if (seq === seqRef.current) setState({ data: null, error, doneKey: depKey });
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  return {
    data: state.data,
    error: state.error,
    loading: state.doneKey !== depKey,
    reload,
  };
}
