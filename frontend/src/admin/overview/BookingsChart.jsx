import { useState } from 'react';
import { formatCount } from '../../lib/format.js';
import {
  BarChart,
  Badge,
  Card,
  ChartTabs,
  LineChart,
  Muted,
  SectionTitle,
} from '../../ui/index.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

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
 * @param {{ weeklyBookings: { totalLabel: string, deltaLabel: string, caption: string, values: number[], mobileY: number[], series: { label: string, fullDate: string, online: number, mobile: number }[] }, compact?: boolean }} props
 */
export function BookingsChart({ weeklyBookings, compact = false }) {
  const [mode, setMode] = useState('online');
  if (compact) return <CompactBookingsChart weeklyBookings={weeklyBookings} />;
  const series = weeklyBookings.series || [];
  const totals = {
    online: series.reduce((sum, d) => sum + d.online, 0),
    mobile: series.reduce((sum, d) => sum + d.mobile, 0),
  };
  const data = series.map((d) => ({
    label: d.label,
    fullDate: d.fullDate,
    value: mode === 'online' ? d.online : d.mobile,
  }));
  return (
    <Card padding="none" className="col-span-3 flex flex-col overflow-hidden">
      <div className="flex items-stretch justify-between border-0 border-b border-solid border-line">
        <div className="flex-1 flex flex-col justify-center gap-0.5 px-6 py-4">
          <SectionTitle>Bookings overview</SectionTitle>
          <Muted size={13}>{weeklyBookings.caption}</Muted>
        </div>
        <ChartTabs
          label="Booking channel"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'online', label: 'Online', total: formatCount(totals.online) },
            { value: 'mobile', label: 'Mobile', total: formatCount(totals.mobile) },
          ]}
        />
      </div>
      <div className="p-6 pt-5 flex-1 flex flex-col justify-center">
        <BarChart
          data={data}
          tone={mode === 'online' ? 'brand' : 'light'}
          label="Bookings rose from 40 on Monday to 110 on Sunday"
        />
      </div>
    </Card>
  );
}
