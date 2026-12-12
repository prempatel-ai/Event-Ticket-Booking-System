import { Badge, Card, LineChart, Muted, SectionTitle } from '../../ui/index.js';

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
 * Weekly bookings card with desktop 600x220 or mobile compact 300x90 chart.
 * @param {{ weeklyBookings: { totalLabel: string, deltaLabel: string, caption: string, values: number[], mobileY: number[] }, compact?: boolean }} props
 */
export function BookingsChart({ weeklyBookings, compact = false }) {
  if (compact) return <CompactBookingsChart weeklyBookings={weeklyBookings} />;
  return (
    <Card className="col-span-3">
      <SectionTitle>Bookings this week</SectionTitle>
      <Muted>{weeklyBookings.caption}</Muted>
      <LineChart
        values={weeklyBookings.values}
        label="Bookings rose from 40 on Monday to 110 on Sunday"
      />
    </Card>
  );
}
