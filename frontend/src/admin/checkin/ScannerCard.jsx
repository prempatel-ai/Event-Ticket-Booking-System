import { CHECKIN_GATES } from '../../api/fixtures/checkInSample.js';
import { Badge, Button, Card, Icon, Input, Muted, Segmented, Select } from '../../ui/index.js';

const MODES = [
  { value: 'scan', label: 'Scan QR' },
  { value: 'code', label: 'Enter code' },
];

function ScanViewfinder({ onSimulate }) {
  return (
    <>
      <div className="relative h-64 mt-4 rounded-12 bg-ink grid place-items-center overflow-hidden">
        <span className="absolute top-3.5 left-3.5 bg-surface/15 text-surface text-12 font-medium px-2.5 py-1 rounded-6">
          Camera ready
        </span>
        <div className="relative w-44 h-44 grid place-items-center">
          <span className="absolute top-0 left-0 w-7 h-7 border-0 border-t-2 border-l-2 border-solid border-surface rounded-tl-8" />
          <span className="absolute top-0 right-0 w-7 h-7 border-0 border-t-2 border-r-2 border-solid border-surface rounded-tr-8" />
          <span className="absolute bottom-0 left-0 w-7 h-7 border-0 border-b-2 border-l-2 border-solid border-surface rounded-bl-8" />
          <span className="absolute bottom-0 right-0 w-7 h-7 border-0 border-b-2 border-r-2 border-solid border-surface rounded-br-8" />
          <span className="w-36 h-0.5 bg-brand-light rounded-full" />
        </div>
        <span className="absolute bottom-3.5 text-field text-13">
          Hold the guest’s QR code inside the frame
        </span>
      </div>
      <div className="flex items-center justify-between gap-3 mt-3 flex-wrap">
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => onSimulate('valid')}>
            Test valid scan
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onSimulate('used')}>
            Test duplicate
          </Button>
        </div>
        <Muted size={12}>Scanner active</Muted>
      </div>
    </>
  );
}

function CodeLookup({ code, onCode, matches, onCheckIn }) {
  return (
    <div className="mt-5">
      <Input
        id="ticket-code"
        label="Ticket code"
        value={code}
        onChange={(e) => onCode(e.target.value)}
        placeholder="EVT-8F3"
        hint="Printed under the QR code on the ticket and in the confirmation email."
      />
      <div className="mt-5 text-13 font-bold text-ink">
        {matches.length} {matches.length === 1 ? 'match' : 'matches'}
      </div>
      <div className="flex flex-col gap-2.5 mt-2.5">
        {matches.map((t) => (
          <div
            key={t.ref}
            className="flex items-center gap-3 border border-solid border-line rounded-12 px-4 py-3.5"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <b className="text-14 text-ink">{t.ref}</b>
                <Badge tone={t.status === 'confirmed' ? 'ok' : 'ps'}>
                  {t.status === 'confirmed'
                    ? 'Confirmed'
                    : t.status === 'used'
                      ? 'Used'
                      : 'Cancelled'}
                </Badge>
              </div>
              <Muted size={13} className="mt-0.5">
                {t.guest} · {t.qty} {t.qty === 1 ? 'ticket' : 'tickets'} · {t.event}
              </Muted>
            </div>
            <Button
              variant={t.status === 'confirmed' ? 'primary' : 'ghost'}
              disabled={t.status !== 'confirmed'}
              onClick={() => onCheckIn(t)}
            >
              Check in
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Scanner / manual ticket-code entry card for Gate check-in. */
export function ScannerCard({
  mode,
  onMode,
  gate,
  onGate,
  code,
  onCode,
  matches,
  onCheckIn,
  onSimulate,
}) {
  return (
    <Card>
      <div className="flex justify-between items-center flex-wrap gap-3">
        <Segmented label="Check-in mode" options={MODES} value={mode} onChange={onMode} />
        <div className="flex items-center gap-2.5">
          <Muted as="span" size={14}>
            Gate
          </Muted>
          <Select
            aria-label="Gate"
            options={CHECKIN_GATES}
            value={gate}
            onChange={(e) => onGate(e.target.value)}
            className="w-32"
          />
        </div>
      </div>
      {mode === 'scan' ? (
        <ScanViewfinder onSimulate={onSimulate} />
      ) : (
        <CodeLookup code={code} onCode={onCode} matches={matches} onCheckIn={onCheckIn} />
      )}
    </Card>
  );
}
