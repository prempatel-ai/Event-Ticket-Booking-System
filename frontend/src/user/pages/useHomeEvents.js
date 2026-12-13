import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNow } from '../../lib/clock.js';
import { useAsync } from '../../lib/useAsync.js';
import { useDebounce } from '../../lib/useDebounce.js';
import { listEvents, searchEvents } from '../api/userApi.js';
import { readStoredCity, writeStoredCity } from '../layout/cityStorage.js';
import { applyClientView, DEFAULT_FILTERS, hasServerFilters } from '../model/filters.js';

/** State and async loader hook for public event discovery. */
export function useHomeEvents() {
  const now = useNow();
  const [filters, setFilters] = useState(() => ({ ...DEFAULT_FILTERS, city: readStoredCity() }));
  const [allCities, setAllCities] = useState([]);
  const debouncedQ = useDebounce(filters.q, 250);
  const queryKey = JSON.stringify({ ...filters, q: debouncedQ });

  const { data, loading, error, reload } = useAsync(
    () => searchEvents({ ...filters, q: debouncedQ }, { now }),
    [queryKey]
  );

  useEffect(() => {
    listEvents()
      .then((all) => {
        const list = [...new Set(all.map((e) => e.city).filter(Boolean))].sort();
        if (list.length > 0) setAllCities(list);
      })
      .catch(() => {});
  }, []);

  const updateFilters = useCallback((patch) => {
    setFilters((prev) => {
      if ('city' in patch) writeStoredCity(patch.city);
      return { ...prev, ...patch };
    });
  }, []);

  const resetFilters = useCallback(() => {
    writeStoredCity('');
    setFilters(DEFAULT_FILTERS);
  }, []);

  const events = useMemo(() => data ?? [], [data]);
  const visible = useMemo(() => applyClientView(events, filters), [events, filters]);
  const cities = useMemo(() => {
    const fromVisible = events.map((e) => e.city).filter(Boolean);
    return [...new Set([...allCities, ...fromVisible])].sort();
  }, [allCities, events]);
  const active = hasServerFilters(filters) || filters.availableOnly || filters.sort !== 'soonest';

  return {
    filters,
    visible,
    cities,
    active,
    loading: loading && !data,
    refreshing: loading && Boolean(data),
    error: error?.message || '',
    reload,
    updateFilters,
    resetFilters,
  };
}
