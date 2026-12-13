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

function ActivityRow({ item }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-0 border-b border-solid border-line-soft last:border-b-0">
      <div className="min-w-0 flex flex-col gap-0.5">
        <div className="text-14 text-ink">
          <span className="font-semibold">{item.actor}</span>{' '}
          <span className="text-muted">{item.action}</span>{' '}
          {item.target && <span className="font-semibold">{item.target}</span>}
        </div>
        {item.detail && <Muted size={12}>{item.detail}</Muted>}
      </div>
      <div className="flex items-center gap-3 shrink-0">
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
          <div className="text-12 font-semibold uppercase tracking-wider text-muted pb-1">
            {group}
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

  const items = data?.items || [];
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter && item.type !== typeFilter) return false;
      if (!q) return true;
      return `${item.actor} ${item.target} ${item.detail} ${item.reference}`.toLowerCase().includes(q);
    });
  }, [items, typeFilter, search]);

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
      <Card className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented
            label="Filter activity by type"
            options={TYPE_TABS}
            value={typeFilter}
            onChange={setTypeFilter}
          />
          <div className="w-full sm:w-72">
            <Input
              aria-label="Search activity"
              placeholder="Search guest, event, or reference…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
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
            <ActivityGroups items={filtered} />
          )}
        </div>
      </Card>
    </div>
  );
}
