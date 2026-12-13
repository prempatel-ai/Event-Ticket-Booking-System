import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatCount } from '../../lib/format.js';
import { Button, Card, FilterChips, Muted, SectionTitle, TextLink } from '../../ui/index.js';
import { ActivityRow } from './ActivityRow.jsx';

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'booking', label: 'Bookings' },
  { value: 'cancellation', label: 'Cancellations' },
  { value: 'seats', label: 'Seats' },
  { value: 'rejected_scan', label: 'Check-ins' },
];

function ActivitySummaryStrip({ summary = {} }) {
  const cells = [
    ['Bookings today', summary?.bookingsToday ?? 0],
    ['Cancellations', summary?.cancellations ?? 0],
    ['Seats added', summary?.seatsAdded ?? 0],
    ['Rejected scans', summary?.rejectedScans ?? 0],
  ];
  return (
    <div className="grid grid-cols-4 mt-5 bg-canvas-alt border border-solid border-line-soft rounded-12">
      {cells.map(([lbl, val], idx) => (
        <div
          key={lbl}
          className={
            idx > 0 ? 'py-3.5 px-5 border-0 border-l border-solid border-line-soft' : 'py-3.5 px-5'
          }
        >
          <Muted size={12}>{lbl}</Muted>
          <div className="text-22 font-semibold tracking-tight mt-1">{formatCount(val)}</div>
        </div>
      ))}
    </div>
  );
}

function ActivityGroups({ filtered, compact }) {
  return ['Today', 'Yesterday'].map((grp) => {
    const items = filtered.filter((a) => a.group === grp);
    if (items.length === 0) return null;
    return (
      <div key={grp}>
        <div className="text-12 font-semibold tracking-wider text-muted uppercase mt-5">{grp}</div>
        {items.map((item) => (
          <ActivityRow key={item.id} item={item} compact={compact} />
        ))}
      </div>
    );
  });
}

/** Recent activity card with filter tabs, summary strip, and Today/Yesterday groups. */
export function ActivityFeed({ activity, summary, compact = false }) {
  const [tab, setTab] = useState('all');
  const filtered = tab === 'all' ? activity : activity.filter((a) => a.type === tab);
  return (
    <Card padding={compact ? 'md' : 'lg'} className={compact ? 'pb-3' : undefined}>
      <div className="flex justify-between items-center">
        <SectionTitle className={compact ? 'text-16' : 'text-20'}>Recent activity</SectionTitle>
        <TextLink to="/admin/activity" className="text-14">
          {compact ? 'View all' : 'View full log'}
        </TextLink>
      </div>
      <FilterChips
        label="Filter activity"
        options={TABS}
        value={tab}
        onChange={setTab}
        variant={compact ? 'pills' : 'underline'}
        className={compact ? 'mt-3.5 -mx-4 px-4' : 'mt-4'}
      />
      {!compact && <ActivitySummaryStrip summary={summary} />}
      <ActivityGroups filtered={filtered} compact={compact} />
      {compact && (
        <Button
          as={Link}
          to="/admin/activity"
          variant="ghost"
          fullWidth
          className="mt-3 no-underline"
        >
          View full log
        </Button>
      )}
    </Card>
  );
}
