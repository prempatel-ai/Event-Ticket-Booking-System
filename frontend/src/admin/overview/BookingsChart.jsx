import { useState } from 'react';
import { formatCount, formatPrice } from '../../lib/format.js';
import {
  BarChart,
  Badge,
  Card,
  LineChart,
  Muted,
  SectionTitle,
  Segmented,
} from '../../ui/index.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const RANGE_OPTIONS = [
  { value: '7d', label: '7 days' },
  { value: '21d', label: '21 days' },
];

function CompactBookingsChart({ weeklyBookings }) {
  return (
    <Card padding="md">
      <div className="flex justify-between items-start">
        <div>
          <SectionTitle className="text-16">Bookings this week</SectionTitle>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-28 font-semibold tracking-tight">
              {weeklyBookings.totalLabel}
            </span>
            <Badge tone="ok">{weeklyBookings.deltaLabel}</Badge>
          </div>
        </div>
        <Muted size={13}>Last 7 days</Muted>
      </div>
      <LineChart
        variant="compact"
        values={weeklyBookings.values}
        yOverride={weeklyBookings.mobileY}
        label="Daily bookings rose through the week"
      />
      <div className="flex justify-between text-11 text-muted mt-1.5">
        {DAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
    </Card>
  );
}

/**
 * Interactive daily bookings bar chart on desktop and compact sparkline on mobile.
 * @param {{ weeklyBookings: { totalLabel: string, deltaLabel: string, caption: string, values: number[], mobileY: number[], series: { label: string, fullDate: string, online: number }[] }, compact?: boolean }} props
 */
export function BookingsChart({ weeklyBookings = {}, compact = false }) {
  const [range, setRange] = useState('21d');
  if (compact) return <CompactBookingsChart weeklyBookings={weeklyBookings} />;
  const series = weeklyBookings?.series || [];
  const slice = range === '7d' ? series.slice(-7) : series;
  const total = slice.reduce((sum, d) => sum + d.online, 0);
  const totalRevenue = slice.reduce((sum, d) => sum + (d.revenue || 0), 0);
  const data = slice.map((d) => ({
    label: d.label,
    fullDate: d.fullDate,
    value: d.online,
    revenue: d.revenue,
  }));
  return (
    <Card padding="none" className="col-span-3 flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-4 flex-wrap px-6 py-4 border-0 border-b border-solid border-line">
        <div>
          <div className="flex items-center gap-2.5">
            <SectionTitle>Bookings overview</SectionTitle>
            {weeklyBookings.deltaLabel && <Badge tone="ok">{weeklyBookings.deltaLabel}</Badge>}
          </div>
          <Muted size={13} className="mt-0.5">
            {`${formatCount(total)} confirmed tickets${totalRevenue > 0 ? ` · ${formatPrice(totalRevenue)}` : ''} in the last ${range === '7d' ? '7' : '21'} days`}
          </Muted>
        </div>
        <Segmented label="Date range" options={RANGE_OPTIONS} value={range} onChange={setRange} />
      </div>
      <div className="p-6 pt-5 flex-1 flex flex-col justify-center">
        <BarChart data={data} label="Bookings rose from 40 on Monday to 110 on Sunday" />
      </div>
    </Card>
  );
}
