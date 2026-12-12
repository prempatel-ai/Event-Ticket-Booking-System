import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/index.js';
import { useNow } from '../../lib/clock.js';
import { downloadText } from '../../lib/download.js';
import { useAsync } from '../../lib/useAsync.js';
import { useDebounce } from '../../lib/useDebounce.js';
import { useMediaQuery } from '../../lib/useMediaQuery.js';
import { useToast } from '../../ui/index.js';
import { DESKTOP_PAGE_SIZE, MOBILE_PAGE_SIZE } from './constants.js';
import { runQuickAddSeats } from './QuickAddSeats.js';
import { useEditEvent } from './useEditEvent.js';
import { useEventQueryParams } from './useEventQueryParams.js';

function useEventsData(qState, now) {
  const [searchInput, setSearchInput] = useState(qState.q);
  const [mobileCount, setMobileCount] = useState(MOBILE_PAGE_SIZE);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const debounced = useDebounce(searchInput, 250);
  const nowKey = now.toISOString().slice(0, 13);
  const listState = useAsync(
    () =>
      adminApi.events.list({
        search: debounced,
        category: qState.category,
        status: qState.status,
        sort: qState.sort,
        now,
      }),
    [debounced, qState.category, qState.status, qState.sort, nowKey]
  );
  const countsState = useAsync(
    () => adminApi.events.counts({ search: debounced, category: qState.category, now }),
    [debounced, qState.category, nowKey]
  );
  const reloadAll = useCallback(() => {
    listState.reload();
    countsState.reload();
  }, [listState, countsState]);
  return {
    searchInput,
    setSearchInput,
    mobileCount,
    setMobileCount,
    showMobileFilters,
    setShowMobileFilters,
    debounced,
    listState,
    countsState,
    reloadAll,
  };
}

function buildFilterProps(isDesktop, qState, data) {
  return {
    isDesktop,
    counts: data.countsState.data,
    status: qState.status,
    search: data.searchInput,
    category: qState.category,
    sort: qState.sort,
    showMobileFilters: data.showMobileFilters,
    onToggleMobileFilters: () => data.setShowMobileFilters((v) => !v),
    onStatus: (v) => qState.update({ status: v, page: 1 }),
    onSearch: (v) => {
      data.setSearchInput(v);
      qState.update({ q: v, page: 1 });
    },
    onCategory: (v) => qState.update({ category: v, page: 1 }),
    onSort: (v) => qState.update({ sort: v, page: 1 }),
  };
}

function buildBodyProps({
  isDesktop,
  qState,
  data,
  events,
  visible,
  now,
  showToast,
  navigate,
  setAddSeatsEvent,
}) {
  const onClear = () => {
    data.setSearchInput('');
    data.setMobileCount(MOBILE_PAGE_SIZE);
    qState.update({ status: '', q: '', category: '', sort: 'date_asc', page: 1 });
  };
  return {
    isDesktop,
    listState: data.listState,
    events,
    visible,
    reloadAll: data.reloadAll,
    onClear,
    hasFilter: Boolean(
      qState.status || data.debounced || qState.category || qState.sort !== 'date_asc'
    ),
    onEdit: (id) => qState.update({ edit: id }),
    onAddSeats: (ev) => setAddSeatsEvent(ev),
    onBookings: (id) => navigate(`/admin/bookings?event=${id}`),
    onCopy: (code) => {
      navigator.clipboard?.writeText(code);
      showToast({ message: 'Code copied' });
    },
  };
}

function buildPaginationProps(isDesktop, qState, data, total, visibleCount) {
  return {
    isDesktop,
    page: qState.page,
    pageSize: DESKTOP_PAGE_SIZE,
    total,
    visibleCount,
    onPageChange: (p) => qState.update({ page: p }),
    onLoadMore: () => data.setMobileCount((c) => c + MOBILE_PAGE_SIZE),
  };
}

function assemble({
  isDesktop,
  qState,
  data,
  editState,
  closeEdit,
  now,
  showToast,
  navigate,
  setAddSeatsEvent,
}) {
  const events = data.listState.data || [];
  const visible = isDesktop
    ? events.slice((qState.page - 1) * DESKTOP_PAGE_SIZE, qState.page * DESKTOP_PAGE_SIZE)
    : events.slice(0, data.mobileCount);
  const onExport = async () => {
    const csv = await adminApi.events.exportCsv({
      search: data.debounced,
      category: qState.category,
      status: qState.status,
      sort: qState.sort,
      now,
    });
    downloadText('events.csv', csv, 'text/csv;charset=utf-8');
  };
  return {
    isDesktop,
    events,
    visible,
    editId: qState.editId,
    editState,
    closeEdit,
    onExport,
    filterProps: buildFilterProps(isDesktop, qState, data),
    bodyProps: buildBodyProps({
      isDesktop,
      qState,
      data,
      events,
      visible,
      now,
      showToast,
      navigate,
      setAddSeatsEvent,
    }),
    paginationProps: buildPaginationProps(isDesktop, qState, data, events.length, visible.length),
  };
}

/** Combine URL query params, async loading, quick-add seats, export, and edit state for `EventsPanel`. */
export function useEventsPanelState() {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const navigate = useNavigate();
  const now = useNow();
  const { showToast } = useToast();
  const [addSeatsEvent, setAddSeatsEvent] = useState(null);
  const qState = useEventQueryParams();
  const data = useEventsData(qState, now);
  const update = qState.update;
  const closeEdit = useCallback(() => update({ edit: '' }), [update]);
  const editState = useEditEvent({
    editId: qState.editId,
    now,
    showToast,
    onClose: closeEdit,
    onSaved: data.reloadAll,
  });
  return {
    ...assemble({ isDesktop, qState, data, editState, closeEdit, now, showToast, navigate, setAddSeatsEvent }),
    addSeatsEvent,
    closeAddSeats: () => setAddSeatsEvent(null),
    confirmAddSeats: (ev, amount) =>
      runQuickAddSeats({ event: ev, api: adminApi, showToast, onDone: data.reloadAll, now, amount }),
  };
}
