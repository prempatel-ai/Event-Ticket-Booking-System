import { useMemo, useState } from 'react';
import { adminApi } from '../../api/index.js';
import { formatCount } from '../../lib/format.js';
import { PageHeader } from '../../lib/topbarSlot.jsx';
import { useAsync } from '../../lib/useAsync.js';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  Muted,
  Segmented,
  Skeleton,
  StatCard,
} from '../../ui/index.js';

const TYPE_TABS = [
  { value: '', label: 'All' },
  { value: 'booking', label: 'Bookings' },
  { value: 'cancellation', label: 'Cancellations' },
  { value: 'event', label: 'Events' },
];

function ActivityStats({ summary }) {
  const cards = [
    { label: 'Bookings today', value: formatCount(summary?.bookingsToday ?? 0), caption: 'Confirmed orders' },
    { label: 'Tickets today', value: formatCount(summary?.ticketsToday ?? 0), caption: 'Seats reserved' },
    { label: 'Cancellations', value: formatCount(summary?.cancellations ?? 0), caption: 'Recent refunds' },
    { label: 'Events published', value: formatCount(summary?.eventsCreated ?? 0), caption: 'Created today' },
  ];
  return (
    <Card padding="none" className="grid grid-cols-2 md:grid-cols-4">
      {cards.map((c, i) => (
        <StatCard
          key={c.label}
          {...c}
          className={i > 0 ? 'border-0 border-t md:border-t-0 md:border-l border-solid border-line-soft' : undefined}
        />
      ))}
    </Card>
  );
}

const PAGE_SIZE = 20;

const TYPE_META = {
  booking: {
    bg: 'bg-success-soft text-success-ink',
    path: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V7z',
  },
  cancellation: {
    bg: 'bg-danger-soft text-danger-ink',
    path: 'M18 6 6 18M6 6l12 12',
  },
  event: {
    bg: 'bg-brand-soft text-brand-ink',
    path: 'M8 2v3M16 2v3M3 9h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
  },
};

function ActivityTypeIcon({ type }) {
  const meta = TYPE_META[type] || TYPE_META.event;
  return (
    <span
      aria-hidden="true"
      className={`w-8 h-8 rounded-8 grid place-items-center shrink-0 mt-0.5 ${meta.bg}`}
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={meta.path} />
      </svg>
    </span>
  );
}

function ActivityRow({ item }) {
  return (
    <div className="flex items-start justify-between gap-3 py-3 px-2 -mx-2 rounded-8 hover:bg-canvas-alt/70 transition-colors border-0 border-b border-solid border-line-soft last:border-b-0">
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <ActivityTypeIcon type={item.type} />
        <div className="min-w-0 flex-1 flex flex-col gap-0.5">
          <div className="text-14 text-ink leading-snug break-words">
            <span className="font-semibold">{item.actor}</span>{' '}
            <span className="text-muted">{item.action}</span>{' '}
            {item.target && <span className="font-semibold">{item.target}</span>}
          </div>
          {item.detail && (
            <Muted size={12} className="truncate">
              {item.detail}
            </Muted>
          )}
        </div>
      </div>
      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 sm:gap-3 shrink-0">
        <Badge tone={item.tone}>{item.badge}</Badge>
        <Muted size={12} className="whitespace-nowrap">
          {item.clockTime || item.relTime}
        </Muted>
      </div>
    </div>
  );
}

function ActivityGroups({ items }) {
  const groups = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const key = item.group || 'Recent';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    }
    return [...map.entries()];
  }, [items]);

  return (
    <div className="flex flex-col gap-5">
      {groups.map(([group, rows]) => (
        <div key={group} className="flex flex-col gap-1">
          <div className="flex items-center gap-2 pb-1.5 border-0 border-b border-solid border-line-soft">
            <span className="text-11 font-bold uppercase tracking-wider text-muted">
              {group}
            </span>
            <span className="text-11 font-semibold text-muted bg-chip px-1.5 py-0.5 rounded-6">
              {rows.length}
            </span>
          </div>
          <div>
            {rows.map((item) => (
              <ActivityRow key={item.id} item={item} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ActivityRowsSkeleton({ rows = 6 }) {
  return (
    <div className="flex flex-col divide-y divide-line-soft">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 py-3.5">
          <div className="flex flex-col gap-2 min-w-0 flex-1">
            <Skeleton className="h-4 w-64 max-w-full" />
            <Skeleton className="h-3 w-44 max-w-full" />
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-3.5 w-14" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ActivitySkeleton() {
  return (
    <div role="status" aria-label="Loading activity…" className="flex flex-col gap-6">
      <Card padding="none" className="grid grid-cols-2 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="p-5 flex flex-col gap-2 border-0 border-l first:border-l-0 border-solid border-line-soft">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-3 w-20" />
          </div>
        ))}
      </Card>
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-10 w-80 rounded-[10px]" />
          <Skeleton className="h-10 w-72 rounded-[10px]" />
        </div>
        <ActivityRowsSkeleton rows={6} />
      </Card>
    </div>
  );
}

/** Live admin Activity log connected to backend bookings, cancellations, and events. */
export function ActivityPage() {
  const { data, loading, error, reload } = useAsync(() => adminApi.activity.feed({ limit: 80 }), []);
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const items = data?.items || [];
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter && item.type !== typeFilter) return false;
      if (!q) return true;
      return `${item.actor} ${item.target} ${item.detail} ${item.reference}`.toLowerCase().includes(q);
    });
  }, [items, typeFilter, search]);

  const visibleItems = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visibleCount;

  if (loading && !data) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Activity" />
        <ActivitySkeleton />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Activity"
        actions={
          <Button variant="ghost" size="sm" onClick={reload}>
            Refresh
          </Button>
        }
      />
      {error && !data && <ErrorBanner message="Couldn't load activity feed." onRetry={reload} />}
      <ActivityStats summary={data?.summary} />
      <Card className="flex flex-col gap-4 overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="max-w-full overflow-x-auto">
            <Segmented
              label="Filter activity by type"
              options={TYPE_TABS}
              value={typeFilter}
              onChange={(val) => {
                setTypeFilter(val);
                setVisibleCount(PAGE_SIZE);
              }}
            />
          </div>
          <div className="w-full md:w-64 shrink-0">
            <Input
              aria-label="Search activity"
              placeholder="Search guest, event, or reference…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
            />
          </div>
        </div>
        <div>
          {loading ? (
            <ActivityRowsSkeleton rows={6} />
          ) : filtered.length === 0 ? (
            <EmptyState
              message={typeFilter || search ? 'No activity matches your filters.' : 'No activity recorded yet.'}
              actionLabel={typeFilter || search ? 'Clear filters' : undefined}
              onAction={typeFilter || search ? () => { setTypeFilter(''); setSearch(''); } : undefined}
            />
          ) : (
            <>
              <ActivityGroups items={visibleItems} />
              {hasMore && (
                <div className="pt-4 mt-2 border-0 border-t border-solid border-line-soft flex items-center justify-between gap-3">
                  <Muted size={12}>
                    Showing {visibleItems.length} of {filtered.length}
                  </Muted>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  >
                    Show more
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
