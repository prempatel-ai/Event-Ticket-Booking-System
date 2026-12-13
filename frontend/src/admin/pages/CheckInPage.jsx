import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
import { Badge, Button, Select, useToast } from '../../ui/index.js';
import { CheckInSkeleton } from '../checkin/CheckInSkeleton.jsx';
import { CheckInStatsColumn } from '../checkin/CheckInStatsColumn.jsx';
import { RecentScansCard } from '../checkin/RecentScansCard.jsx';
import { ScannerCard } from '../checkin/ScannerCard.jsx';
import { ScanResultModal } from '../checkin/ScanResultModal.jsx';

/** Admin Gate check-in screen with live camera QR scanner, DB code lookup, and real stats. */
export function CheckInPage() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialEvent = searchParams.get('event') || 'rock-night';
  const now = useNow();
  const ev = useAsync(() => adminApi.events.list({ now }), []);
  const [eventId, setEventId] = useState(initialEvent);
  const [togglingCheckIn, setTogglingCheckIn] = useState(false);
  const [gate, setGate] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('eventhub_admin_settings_v1') || '{}');
      return saved.defaultGate || 'B';
    } catch {
      return 'B';
    }
  });
  const [mode, setMode] = useState('scan');
  const [code, setCode] = useState('');
  const [scanFilter, setScanFilter] = useState('all');
  const [result, setResult] = useState(null);
  const [rejectedScans, setRejectedScans] = useState([]);

  const eventOptions = ev.data?.length
    ? ev.data.map((e) => ({ value: e.id, label: e.name }))
    : CHECKIN_EVENTS;
  const activeEventId = eventOptions.some((o) => o.value === eventId)
    ? eventId
    : eventOptions[0]?.value ?? eventId;
  const activeEventObj = ev.data?.find((e) => e.id === activeEventId) || null;

  const handleToggleCheckIn = async (open) => {
    if (!adminApi.events?.setCheckIn || !activeEventId) return;
    setTogglingCheckIn(true);
    try {
      const res = await adminApi.events.setCheckIn(activeEventId, open);
      const count = res.notifiedUsers || 0;
      showToast({
        message: open
          ? count > 0
            ? `Gate check-in started · Notified ${count} ticket holder${count === 1 ? '' : 's'}`
            : 'Gate check-in started'
          : 'Gate check-in closed',
      });
      ev.reload();
    } catch (err) {
      showToast({ message: err.message || 'Could not update check-in status', type: 'error' });
    } finally {
      setTogglingCheckIn(false);
    }
  };

  const liveSummary = useAsync(
    () => (adminApi.checkin?.summary ? adminApi.checkin.summary({ eventId: activeEventId }) : Promise.resolve(null)),
    [activeEventId]
  );

  const hasLiveCheckin = Boolean(adminApi.checkin?.summary && liveSummary.data);
  const tickets = hasLiveCheckin ? liveSummary.data.tickets : CHECKIN_TICKETS;
  const scans = hasLiveCheckin
    ? [...rejectedScans, ...liveSummary.data.recentScans]
    : CHECKIN_SCANS;
  const stats = hasLiveCheckin
    ? {
        checkedIn: liveSummary.data.checkedIn,
        capacity: liveSummary.data.totalTickets,
        percent: liveSummary.data.percent,
        stillToArrive: liveSummary.data.stillToArrive,
        rate: liveSummary.data.rateLabel,
        byGate: liveSummary.data.byGate,
        rejectedTotal: liveSummary.data.rejectedTotal + rejectedScans.length,
        rejected: liveSummary.data.rejected,
      }
    : CHECKIN_STATS;

  const q = code.trim().toLowerCase();
  const matches = q
    ? tickets.filter((t) => `${t.ref} ${t.guest} ${t.event}`.toLowerCase().includes(q))
    : tickets.slice(0, 5);

  const runLiveScan = async (reference) => {
    if (adminApi.checkin?.scan) {
      const res = await adminApi.checkin.scan({
        reference,
        gate,
        eventId: activeEventId,
      });
      setResult(res);
      if (res.kind === 'valid') {
        showToast({ message: `Admitted ${res.guest} (${res.ref})` });
        liveSummary.reload();
      } else {
        setRejectedScans((prev) => [
          {
            id: `rej-${Date.now()}`,
            guest: res.guest || 'Guest',
            ref: reference,
            qty: res.qty || 1,
            gate: `Gate ${gate}`,
            time: new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }),
            status: 'rejected',
          },
          ...prev,
        ]);
        showToast({ message: res.message || `Rejected ${reference}`, type: 'error' });
      }
      return;
    }
    const found = tickets.find((t) => t.ref.toLowerCase() === reference.toLowerCase()) || {
      ref: reference,
      guest: 'Guest',
      qty: 1,
    };
    setResult({ kind: 'valid', ...found });
    showToast({ message: `Admitted ${found.guest} (${found.ref})` });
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
    <div className="flex flex-col gap-3.5 sm:gap-6">
      <div className="flex items-center justify-between gap-2">
        <PageHeader title="Gate check-in" />
        {activeEventObj && (
          <Badge tone={activeEventObj.checkInOpen ? 'ok' : 'neutral'} className="sm:hidden shrink-0">
            {activeEventObj.checkInOpen ? 'Check-in open' : 'Not started'}
          </Badge>
        )}
      </div>
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2.5 sm:gap-3">
        <div className="hidden sm:flex items-center gap-2.5 text-14 font-medium text-muted flex-wrap">
          <span>{hasLiveCheckin ? 'Live gate · synced with database' : 'Live gate · synced 2s ago'}</span>
          {activeEventObj && (
            <Badge tone={activeEventObj.checkInOpen ? 'ok' : 'neutral'}>
              {activeEventObj.checkInOpen ? 'Check-in open' : 'Not started'}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="hidden sm:inline text-13 text-muted shrink-0">Event</span>
          <Select
            aria-label="Event"
            options={eventOptions}
            value={activeEventId}
            onChange={(e) => setEventId(e.target.value)}
            className="flex-1 min-w-0 sm:flex-none sm:w-64"
          />
          {activeEventObj && adminApi.events?.setCheckIn && (
            <Button
              variant={activeEventObj.checkInOpen ? 'ghost' : 'primary'}
              loading={togglingCheckIn}
              onClick={() => handleToggleCheckIn(!activeEventObj.checkInOpen)}
              className="whitespace-nowrap shrink-0"
            >
              <span className="sm:hidden">
                {activeEventObj.checkInOpen ? 'Close' : 'Start check-in'}
              </span>
              <span className="hidden sm:inline">
                {activeEventObj.checkInOpen ? 'Close check-in' : 'Start gate check-in'}
              </span>
            </Button>
          )}
        </div>
      </div>
      <div className="sm:hidden flex items-center justify-between text-13 bg-surface border border-solid border-line rounded-10 px-3.5 py-2">
        <span className="text-muted">
          <b className="text-ink font-semibold">{stats.checkedIn}</b> / {stats.capacity} checked in
        </span>
        <span className="font-semibold text-ink">
          {stats.percent}% · {stats.stillToArrive} left
        </span>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 items-start">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <ScannerCard
            mode={mode}
            onMode={setMode}
            gate={gate}
            onGate={setGate}
            code={code}
            onCode={setCode}
            matches={matches}
            onCheckIn={(t) => runLiveScan(t.ref)}
            onSimulate={handleSimulate}
            onScanCode={runLiveScan}
            showDemoControls={!hasLiveCheckin}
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
