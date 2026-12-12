import { Link } from 'react-router-dom';
import { formatCount } from '../../lib/format.js';
import { Badge, Button, Card, Muted, ProgressBar, SectionTitle } from '../../ui/index.js';

function GateMetricsStrip({ metrics }) {
  return (
    <div className="grid grid-cols-3 bg-canvas-alt border border-solid border-line-soft rounded-10">
      {metrics.map(([lbl, val], idx) => (
        <div
          key={lbl}
          className={
            idx > 0
              ? 'py-2.5 px-3.5 border-0 border-l border-solid border-line-soft'
              : 'py-2.5 px-3.5'
          }
        >
          <Muted size={12}>{lbl}</Muted>
          <div className="text-18 font-semibold mt-0.5">{val}</div>
        </div>
      ))}
    </div>
  );
}

function GateProgress({ checkedIn, capacity, percent }) {
  return (
    <div>
      <div className="flex justify-between items-baseline">
        <span className="text-14">
          <b className="text-22">{formatCount(checkedIn)}</b>{' '}
          <Muted size={14} as="span">
            / {formatCount(capacity)} checked in
          </Muted>
        </span>
        <b className="text-14">{percent}%</b>
      </div>
      <ProgressBar
        value={checkedIn}
        max={capacity}
        width="100%"
        label="Checked in"
        className="h-2 mt-2"
      />
    </div>
  );
}

/**
 * Live gate check-in summary card for desktop and mobile Overview.
 * @param {{ happeningNow: { eventName: string, venueLabel: string, checkedIn: number, capacity: number, percent: number, stillToArrive: number, scanRate: string, rejected: number }, compact?: boolean }} props
 */
export function HappeningNow({ happeningNow, compact = false }) {
  const metrics = [
    [compact ? 'To arrive' : 'Still to arrive', formatCount(happeningNow.stillToArrive)],
    [compact ? 'Rate' : 'Scan rate', happeningNow.scanRate],
    ['Rejected', formatCount(happeningNow.rejected)],
  ];
  const cardCls = compact ? 'flex flex-col gap-3.5' : 'col-span-2 flex flex-col gap-3';
  const titleCls = compact ? 'text-22 tracking-tight' : 'text-24 tracking-tight';
  return (
    <Card padding={compact ? 'md' : 'lg'} className={cardCls}>
      <div className="flex justify-between items-center">
        <Muted size={13}>Happening now</Muted>
        <Link to="/admin/check-in" className="no-underline">
          <Badge tone="ok">Check-in open</Badge>
        </Link>
      </div>
      <div>
        <SectionTitle className={titleCls}>{happeningNow.eventName}</SectionTitle>
        <Muted size={13} className="mt-0.5">
          {happeningNow.venueLabel}
        </Muted>
      </div>
      <GateProgress
        checkedIn={happeningNow.checkedIn}
        capacity={happeningNow.capacity}
        percent={happeningNow.percent}
      />
      <GateMetricsStrip metrics={metrics} />
      <Button
        as={Link}
        to="/admin/check-in"
        fullWidth={compact}
        className={compact ? 'no-underline' : 'mt-auto no-underline'}
      >
        Open gate check-in
      </Button>
    </Card>
  );
}
