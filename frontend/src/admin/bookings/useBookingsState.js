import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminApi } from '../../api/index.js';
import { downloadText } from '../../lib/download.js';
import { useAsync } from '../../lib/useAsync.js';
import { useDebounce } from '../../lib/useDebounce.js';
import { useMediaQuery } from '../../lib/useMediaQuery.js';
import { useToast } from '../../ui/index.js';

const PAGE_SIZE = 5;

function useEventParam(onResetPage) {
  const [params, setParams] = useSearchParams();
  const eventId = params.get('event') || '';
  const setEvent = (val) => {
    const next = new URLSearchParams(params);
    if (val) next.set('event', val);
    else next.delete('event');
    setParams(next);
    onResetPage();
  };
  return [eventId, setEvent];
}

function useBookingResults(query, countsQuery, isDesktop, page, selectedId) {
  const listRes = useAsync(() => adminApi.bookings.list(query), [query]);
  const countsRes = useAsync(() => adminApi.bookings.counts(countsQuery), [countsQuery]);
  const statsRes = useAsync(() => adminApi.bookings.stats(), []);
  const eventsRes = useAsync(() => adminApi.events.list({}), []);
  const rows = listRes.data || [];
  const visible = isDesktop
    ? rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    : rows.slice(0, page * PAGE_SIZE);
  const active = rows.find((b) => b.id === selectedId) || rows[0] || null;
  const counts = countsRes.data || { all: 0, confirmed: 0, cancelled: 0 };
  const stats = statsRes.data ? (isDesktop ? statsRes.data.desktop : statsRes.data.mobile) : [];
  const eventOpts = [
    { value: '', label: 'All events' },
    ...(eventsRes.data || []).map((e) => ({ value: e.id, label: e.name })),
  ];
  const tabs = [
    { value: '', label: `All ${counts.all}` },
    { value: 'confirmed', label: `Confirmed ${counts.confirmed}` },
    { value: 'cancelled', label: `Cancelled ${counts.cancelled}` },
  ];
  return {
    loading: listRes.loading && !listRes.data,
    refreshing: listRes.loading && Boolean(listRes.data),
    rows,
    visible,
    active,
    stats,
    eventOpts,
    tabs,
  };
}

function useBookingFilters() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [range, setRange] = useState('30d');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState('EVT-8F3K2A');
  const [eventId, setEvent] = useEventParam(() => setPage(1));
  const debounced = useDebounce(search, 200);
  return {
    search,
    status,
    range,
    page,
    selectedId,
    eventId,
    debounced,
    setPage,
    setSelectedId,
    onSearch: (v) => {
      setSearch(v);
      setPage(1);
    },
    onStatus: (v) => {
      setStatus(v);
      setPage(1);
    },
    onRange: (v) => {
      setRange(v);
      setPage(1);
    },
    onEvent: setEvent,
    onClear: () => {
      setSearch('');
      setStatus('');
      setEvent('');
    },
  };
}

/** Manage URL params, async loading, filtering, pagination, and export for BookingsPage. */
export function useBookingsState() {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const { showToast } = useToast();
  const f = useBookingFilters();
  const countsQuery = useMemo(
    () => ({ search: f.debounced, eventId: f.eventId, range: f.range }),
    [f.debounced, f.eventId, f.range]
  );
  const query = useMemo(() => ({ ...countsQuery, status: f.status }), [countsQuery, f.status]);
  const res = useBookingResults(query, countsQuery, isDesktop, f.page, f.selectedId);
  return {
    ...res,
    ...f,
    isDesktop,
    pageSize: PAGE_SIZE,
    onExport: async () =>
      downloadText(
        'bookings.csv',
        await adminApi.bookings.exportCsv(query),
        'text/csv;charset=utf-8'
      ),
    onCopy: (ref) => {
      navigator.clipboard?.writeText(ref);
      showToast({ message: 'Reference copied' });
    },
  };
}
