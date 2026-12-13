import { Link } from 'react-router-dom';
import { formatCount } from '../../lib/format.js';
import { Badge, Button, Card, Muted, ProgressBar, SectionTitle } from '../../ui/index.js';

function GateMetricsStrip({ metrics }) {
  return (
    <div className="grid grid-cols-3 bg-canvas-alt border border-solid border-line-soft rounded-8">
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
          <div className="text-16 font-semibold text-ink mt-0.5">{val}</div>
        </div>
      ))}
    </div>
  );
}

function ActiveGatesList({ gates }) {
  if (!gates?.length) return null;
  return (
    <div className="border-0 border-t border-solid border-line-soft pt-3 flex flex-col gap-2">
      <Muted size={12} className="font-medium">
        Active gates
      </Muted>
      {gates.map((g) => (
        <div key={g.name} className="flex items-center justify-between text-13">
          <span className="text-ink-2 font-medium truncate">{g.name}</span>
          <span className="text-muted shrink-0">
            <b className="text-ink font-semibold">{formatCount(g.scanned)}</b> · {g.rate}
          </span>
        </div>
      ))}
    </div>
  );
}

function GateProgress({ checkedIn, capacity, percent, isLive = true }) {
  return (
    <div>
      <div className="flex justify-between items-baseline">
        <span className="text-13 text-muted">
          <b className="text-24 font-semibold text-ink tracking-tight">{formatCount(checkedIn)}</b>{' '}
          / {formatCount(capacity)} {isLive ? 'checked in' : 'tickets booked'}
        </span>
        <b className="text-13 font-semibold text-ink">{percent}%</b>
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

function HappeningNowHeader({ eyebrow, statusLabel, statusTone, eventName, venueLabel, titleCls }) {
  return (
    <>
      <div className="flex justify-between items-center">
        <Muted size={13} className="font-medium">
          {eyebrow}
        </Muted>
        <Link to="/admin/check-in" className="no-underline">
          <Badge tone={statusTone}>{statusLabel}</Badge>
        </Link>
      </div>
      <div>
        <SectionTitle className={titleCls}>{eventName}</SectionTitle>
        <Muted size={13} className="mt-0.5">
          {venueLabel}
        </Muted>
      </div>
    </>
  );
}

/**
 * Live gate check-in summary card for desktop and mobile Overview.
 * @param {{ happeningNow: { eventName: string, venueLabel: string, checkedIn: number, capacity: number, percent: number, stillToArrive: number, scanRate: string, rejected: number, gates?: { name: string, scanned: number, rate: string }[] }, compact?: boolean }} props
 */
export function HappeningNow({
  happeningNow,
  compact = false,
  onStartCheckIn,
  startingCheckIn = false,
}) {
  const isLive = happeningNow.isLive ?? true;
  const eyebrow = happeningNow.eyebrow || 'Happening now';
  const statusLabel = happeningNow.statusLabel || 'Check-in open';
  const statusTone = happeningNow.statusTone || 'ok';
  const ctaLabel = happeningNow.ctaLabel || (isLive ? 'Open gate check-in' : 'Start gate check-in');
  const checkInUrl = happeningNow.eventId
    ? `/admin/check-in?event=${happeningNow.eventId}`
    : '/admin/check-in';
  const metrics = [
    [compact ? 'To arrive' : 'Still to arrive', formatCount(happeningNow.stillToArrive)],
    [compact ? 'Rate' : 'Scan rate', happeningNow.scanRate],
    ['Rejected', formatCount(happeningNow.rejected)],
  ];
  const cardCls = compact ? 'flex flex-col gap-3.5' : 'col-span-2 flex flex-col gap-4';
  const titleCls = compact
    ? 'text-20 font-semibold tracking-tight'
    : 'text-22 font-semibold tracking-tight';
  return (
    <Card padding={compact ? 'md' : 'lg'} className={cardCls}>
      <HappeningNowHeader
        eyebrow={eyebrow}
        statusLabel={statusLabel}
        statusTone={statusTone}
        eventName={happeningNow.eventName}
        venueLabel={happeningNow.venueLabel}
        titleCls={titleCls}
      />
      <GateProgress
        checkedIn={happeningNow.checkedIn}
        capacity={happeningNow.capacity}
        percent={happeningNow.percent}
        isLive={isLive}
      />
      <GateMetricsStrip metrics={metrics} />
      {!compact && <ActiveGatesList gates={happeningNow.gates} />}
      {isLive || !onStartCheckIn || !happeningNow.eventId ? (
        <Button as={Link} to={checkInUrl} fullWidth className="mt-auto no-underline">
          {ctaLabel}
        </Button>
      ) : (
        <Button
          fullWidth
          className="mt-auto"
          loading={startingCheckIn}
          onClick={() => onStartCheckIn(happeningNow.eventId)}
        >
          {ctaLabel}
        </Button>
      )}
    </Card>
  );
}
