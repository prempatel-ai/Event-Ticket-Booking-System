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
        <div className="flex flex-col divide-y divide-line-soft">
          {stats.byGate.map((g) => (
            <div key={g.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <b className="text-14 font-semibold text-ink">{g.gate}</b>
                {g.id === activeGate && <Badge tone="ps">This device</Badge>}
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <ProgressBar value={g.pct} max={100} width={72} label={`${g.gate} share`} className="h-1.5" />
                <b className="text-14 font-semibold text-ink w-8 text-right">{g.count}</b>
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <div className="flex justify-between items-baseline mb-3">
          <SectionTitle>Rejected scans</SectionTitle>
          <b className="text-20 font-semibold text-ink">{stats.rejectedTotal}</b>
        </div>
        <div className="flex flex-col divide-y divide-line-soft">
          {stats.rejected.map((r) => (
            <div key={r.label} className="flex items-center justify-between py-2.5 text-14">
              <span className="flex items-center gap-2 text-ink-2">
                <span className={`w-2 h-2 rounded-3 ${r.tone === 'warning' ? 'bg-warning' : 'bg-danger'}`} />
                <span>{r.label}</span>
              </span>
              <b className="font-semibold text-ink">{r.count}</b>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
