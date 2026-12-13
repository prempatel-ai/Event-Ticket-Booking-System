import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { parseFeatured, readFeatured, readFeaturedRaw, subscribeFeatured, writeFeatured } from './featuredStorage.js';

/** Reactive hook for admin-selected featured event IDs. */
export function useFeaturedEvents() {
  const raw = useSyncExternalStore(subscribeFeatured, readFeaturedRaw);
  const ids = useMemo(() => parseFeatured(raw), [raw]);

  const toggleFeatured = useCallback((eventId) => {
    const key = String(eventId);
    const current = readFeatured();
    const next = current.includes(key) ? current.filter((x) => x !== key) : [...current, key];
    writeFeatured(next);
  }, []);

  const isFeatured = useCallback((eventId) => ids.includes(String(eventId)), [ids]);

  return { ids, count: ids.length, isFeatured, toggleFeatured };
}
