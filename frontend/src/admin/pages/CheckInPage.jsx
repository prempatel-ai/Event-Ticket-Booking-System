import { useState } from 'react';
import { adminApi } from '../../api/index.js';
import {
  CHECKIN_EVENTS,
  CHECKIN_SCANS,
  CHECKIN_STATS,
  CHECKIN_TICKETS,
} from '../../api/fixtures/checkInSample.js';
import { useNow } from '../../lib/clock.js';
import { PageHeader } from '../../lib/topbarSlot.jsx';
import { useAsync } from '../../lib/useAsync.js';
import { Select, useToast } from '../../ui/index.js';
import { CheckInSkeleton } from '../checkin/CheckInSkeleton.jsx';
import { CheckInStatsColumn } from '../checkin/CheckInStatsColumn.jsx';
import { RecentScansCard } from '../checkin/RecentScansCard.jsx';
import { ScannerCard } from '../checkin/ScannerCard.jsx';
import { ScanResultModal } from '../checkin/ScanResultModal.jsx';

/** Gate check-in page with QR/code scanner, recent scans log, and live gate stats. */
export function CheckInPage() {
  const { showToast } = useToast();
  const now = useNow();
  const ev = useAsync(() => adminApi.events.list({ now }), []);
  const [eventId, setEventId] = useState('rock-night');
  const [gate, setGate] = useState('B');
  const [mode, setMode] = useState('scan');
  const [code, setCode] = useState('EVT-8F3');
  const [scanFilter, setScanFilter] = useState('all');
  const [result, setResult] = useState(null);
  const matches = CHECKIN_TICKETS.filter((t) =>
    t.ref.toLowerCase().includes(code.trim().toLowerCase())
  );

  if (ev.loading && !ev.data) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Gate check-in" />
        <CheckInSkeleton />
      </div>
    );
  }

  const eventOptions =
    ev.data?.events?.length
      ? ev.data.events.map((e) => ({ value: e.id, label: e.title }))
      : CHECKIN_EVENTS;
  const activeEventId = eventOptions.some((o) => o.value === eventId)
    ? eventId
    : eventOptions[0]?.value ?? eventId;

  const handleCheckIn = (ticket) => {
    setResult({ kind: 'valid', ...ticket });
    showToast({ message: `Admitted ${ticket.guest} (${ticket.ref})` });
  };
  const handleSimulate = (kind) => {
    if (kind === 'valid') setResult({ kind: 'valid', ...CHECKIN_TICKETS[0] });
    else setResult({ kind: 'used', ...CHECKIN_TICKETS[2] });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Gate check-in" />
      <div className="flex justify-between items-center gap-4 flex-wrap">
        <div className="text-14 font-medium text-muted">Live gate · synced 2s ago</div>
        <div className="flex items-center gap-2.5">
          <span className="text-13 text-muted">Event</span>
          <Select aria-label="Event" options={eventOptions} value={activeEventId} onChange={(e) => setEventId(e.target.value)} className="w-72" />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <ScannerCard
            mode={mode}
            onMode={setMode}
            gate={gate}
            onGate={setGate}
            code={code}
            onCode={setCode}
            matches={matches}
            onCheckIn={handleCheckIn}
            onSimulate={handleSimulate}
          />
          <RecentScansCard
            scans={CHECKIN_SCANS}
            filter={scanFilter}
            onFilter={setScanFilter}
            rejectedCount={CHECKIN_STATS.rejectedTotal}
          />
        </div>
        <CheckInStatsColumn stats={CHECKIN_STATS} activeGate={gate} />
      </div>
      <ScanResultModal
        result={result}
        gate={gate}
        onClose={() => setResult(null)}
        onUndo={() => {
          setResult(null);
          showToast({ message: 'Check-in undone' });
        }}
      />
    </div>
  );
}
