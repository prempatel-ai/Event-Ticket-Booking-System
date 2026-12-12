import { useState } from 'react';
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
const SERIES_MODES = [
  { value: 'online', label: 'Online' },
  { value: 'mobile', label: 'Mobile' },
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
 * Weekly bookings card with interactive brand-colored bar chart on desktop and compact sparkline on mobile.
 * @param {{ weeklyBookings: { totalLabel: string, deltaLabel: string, caption: string, values: number[], mobileY: number[] }, compact?: boolean }} props
 */
export function BookingsChart({ weeklyBookings, compact = false }) {
  const [mode, setMode] = useState('online');
  if (compact) return <CompactBookingsChart weeklyBookings={weeklyBookings} />;
  const data = DAYS.map((d, i) => ({
    label: d,
    value:
      mode === 'online' ? weeklyBookings.values[i] : Math.round(weeklyBookings.values[i] * 0.72),
  }));
  return (
    <Card className="col-span-3">
      <div className="flex justify-between items-start gap-4 flex-wrap">
        <div>
          <SectionTitle>Bookings this week</SectionTitle>
          <Muted>{weeklyBookings.caption}</Muted>
        </div>
        <Segmented label="Booking channel" options={SERIES_MODES} value={mode} onChange={setMode} />
      </div>
      <BarChart
        data={data}
        tone={mode === 'online' ? 'brand' : 'light'}
        label="Bookings rose from 40 on Monday to 110 on Sunday"
      />
    </Card>
  );
}
