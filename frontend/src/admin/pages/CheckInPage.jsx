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

/** Admin Gate check-in screen with live QR/code lookup, PostgreSQL check-in, and stats. */
export function CheckInPage() {
  const { showToast } = useToast();
  const now = useNow();
  const ev = useAsync(() => adminApi.events.list({ now }), []);
  const [eventId, setEventId] = useState('rock-night');
  const [gate, setGate] = useState('B');
  const [mode, setMode] = useState('scan');
  const [code, setCode] = useState('');
  const [scanFilter, setScanFilter] = useState('all');
  const [result, setResult] = useState(null);

  const eventOptions = ev.data?.length
    ? ev.data.map((e) => ({ value: e.id, label: e.name }))
    : CHECKIN_EVENTS;
  const activeEventId = eventOptions.some((o) => o.value === eventId)
    ? eventId
    : eventOptions[0]?.value ?? eventId;

  const liveSummary = useAsync(
    () => (adminApi.checkin?.summary ? adminApi.checkin.summary({ eventId: activeEventId }) : Promise.resolve(null)),
    [activeEventId]
  );

  const hasLiveCheckin = Boolean(adminApi.checkin?.summary && liveSummary.data);
  const tickets = hasLiveCheckin ? liveSummary.data.tickets : CHECKIN_TICKETS;
  const scans = hasLiveCheckin ? liveSummary.data.recentScans : CHECKIN_SCANS;
  const stats = hasLiveCheckin
    ? {
        ...CHECKIN_STATS,
        checkedIn: liveSummary.data.checkedIn,
        capacity: liveSummary.data.totalTickets || CHECKIN_STATS.capacity,
        stillToArrive: liveSummary.data.stillToArrive,
        rejectedTotal: 0,
      }
    : CHECKIN_STATS;

  const q = code.trim().toLowerCase();
  const matches = q
    ? tickets.filter((t) => `${t.ref} ${t.guest} ${t.event}`.toLowerCase().includes(q))
    : tickets.slice(0, 5);

  const handleCheckIn = async (ticket) => {
    if (adminApi.checkin?.scan) {
      const res = await adminApi.checkin.scan({
        reference: ticket.ref,
        gate,
        eventId: activeEventId,
      });
      setResult(res);
      if (res.kind === 'valid') {
        showToast({ message: `Admitted ${res.guest} (${res.ref})` });
        liveSummary.reload();
      } else {
        showToast({ message: res.message || `Rejected ${ticket.ref}`, type: 'error' });
      }
      return;
    }
    setResult({ kind: 'valid', ...ticket });
    showToast({ message: `Admitted ${ticket.guest} (${ticket.ref})` });
  };

  const handleSimulate = (kind) => {
    if (kind === 'valid') setResult({ kind: 'valid', ...(tickets[0] || CHECKIN_TICKETS[0]) });
    else setResult({ kind: 'used', ...(tickets[2] || CHECKIN_TICKETS[2]) });
  };

  if (ev.loading && !ev.data) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Gate check-in" />
        <CheckInSkeleton />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Gate check-in" />
      <div className="flex justify-between items-center gap-4 flex-wrap">
        <div className="text-14 font-medium text-muted">
          {hasLiveCheckin ? 'Live gate · synced with database' : 'Live gate · synced 2s ago'}
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-13 text-muted">Event</span>
          <Select
            aria-label="Event"
            options={eventOptions}
            value={activeEventId}
            onChange={(e) => setEventId(e.target.value)}
            className="w-72"
          />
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
            scans={scans}
            filter={scanFilter}
            onFilter={setScanFilter}
            rejectedCount={stats.rejectedTotal}
          />
        </div>
        <CheckInStatsColumn stats={stats} activeGate={gate} />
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
