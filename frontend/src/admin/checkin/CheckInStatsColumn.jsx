import { formatCount } from '../../lib/format.js';
import { Badge, Card, DonutGauge, Muted, ProgressBar, SectionTitle } from '../../ui/index.js';

function ProgressMetricCard({ stats }) {
  return (
    <Card>
      <div className="flex justify-between items-center">
        <div>
          <Muted>Checked in</Muted>
          <div className="text-40 font-semibold tracking-tight leading-none mt-1 text-ink">
            {formatCount(stats.checkedIn)}
          </div>
          <Muted className="mt-1">of {formatCount(stats.capacity)} tickets</Muted>
        </div>
        <DonutGauge value={stats.percent} label={`${stats.percent}% checked in`} showValue />
      </div>
      <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-0 border-t border-solid border-line-soft">
        <div>
          <Muted size={13}>Still to arrive</Muted>
          <b className="text-20 font-semibold text-ink">{formatCount(stats.stillToArrive)}</b>
        </div>
        <div>
          <Muted size={13}>Current rate</Muted>
          <b className="text-20 font-semibold text-ink">{stats.rate}</b>
        </div>
      </div>
    </Card>
  );
}

/** Right-hand Gate check-in summary column (progress, by-gate, rejected breakdown). */
export function CheckInStatsColumn({ stats, activeGate }) {
  return (
    <div className="flex flex-col gap-6">
      <ProgressMetricCard stats={stats} />
      <Card>
        <SectionTitle className="mb-3">By gate</SectionTitle>
        {stats.byGate.map((g) => (
          <div key={g.id} className="py-3 border-0 border-t border-solid border-line-soft">
            <div className="flex justify-between text-14 mb-2">
              <span>
                <b className="font-semibold text-ink">{g.gate}</b>
                {g.id === activeGate && (
                  <Badge tone="ps" className="ml-1.5">
                    This device
                  </Badge>
                )}
              </span>
              <b className="font-semibold text-ink">{g.count}</b>
            </div>
            <ProgressBar value={g.pct} max={100} width="100%" label={`${g.gate} share`} />
          </div>
        ))}
      </Card>
      <Card>
        <div className="flex justify-between items-baseline mb-2">
          <SectionTitle>Rejected scans</SectionTitle>
          <b className="text-20 font-semibold text-ink">{stats.rejectedTotal}</b>
        </div>
        {stats.rejected.map((r) => (
          <div key={r.label} className="py-2.5 border-0 border-t border-solid border-line-soft">
            <div className="flex justify-between text-14 mb-1.5">
              <span className="text-ink-2">{r.label}</span>
              <b className="font-semibold text-ink">{r.count}</b>
            </div>
            <ProgressBar value={r.pct} max={100} width="100%" tone={r.tone} label={r.label} />
          </div>
        ))}
      </Card>
    </div>
  );
}
