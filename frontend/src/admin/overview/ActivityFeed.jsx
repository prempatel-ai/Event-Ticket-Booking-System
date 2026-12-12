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

function ActivitySummaryStrip({ summary }) {
  const cells = [
    ['Bookings today', summary.bookingsToday],
    ['Cancellations', summary.cancellations],
    ['Seats added', summary.seatsAdded],
    ['Rejected scans', summary.rejectedScans],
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

function ActivityGroup({ group, items, compact }) {
  if (items.length === 0) return null;
  return (
    <div>
      <div className="text-12 font-semibold tracking-wider text-muted uppercase mt-5">{group}</div>
      {items.map((item) => (
        <ActivityRow key={item.id} item={item} compact={compact} />
      ))}
    </div>
  );
}

/**
 * Recent activity card with filter tabs, summary strip, and Today/Yesterday groups.
 * @param {{ activity: import('../../api/types.js').ActivityItem[], summary: { bookingsToday: number, cancellations: number, seatsAdded: number, rejectedScans: number }, compact?: boolean }} props
 */
export function ActivityFeed({ activity, summary, compact = false }) {
  const [tab, setTab] = useState('all');
  const filtered = tab === 'all' ? activity : activity.filter((a) => a.type === tab);
  const chipCls = compact ? 'mt-3.5 -mx-4 px-4' : 'mt-4';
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
        className={chipCls}
      />
      {!compact && <ActivitySummaryStrip summary={summary} />}
      {['Today', 'Yesterday'].map((grp) => (
        <ActivityGroup
          key={grp}
          group={grp}
          items={filtered.filter((a) => a.group === grp)}
          compact={compact}
        />
      ))}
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
