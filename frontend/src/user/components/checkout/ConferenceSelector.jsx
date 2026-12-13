import { useState } from 'react';
import { useAuth } from '../../../auth/useAuth.js';
import { formatPrice } from '../../../lib/format.js';
import { Card, Field, Input } from '../../../ui/index.js';
import { TierOptionRow } from './TierOptionRow.jsx';

const PASSES = [
  { id: 'standard', name: 'Standard pass', desc: 'All talks, networking, and lunch included' },
  { id: 'workshop', name: 'Workshop pass', desc: 'Standard pass plus hands-on workshop access' },
  { id: 'student', name: 'Student pass', desc: 'Full conference access. Bring a valid student ID.' },
];

function AttendeeDetailsCard({ user }) {
  const [badgeName, setBadgeName] = useState(user?.name || '');
  const [badgeEmail, setBadgeEmail] = useState(user?.email || '');
  const [org, setOrg] = useState('');
  const [role, setRole] = useState('');

  return (
    <Card className="p-6 rounded-12 space-y-4">
      <h2 className="m-0 text-20 font-semibold text-ink">Attendee details</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Name on badge" htmlFor="badge-name"><Input id="badge-name" value={badgeName} onChange={(e) => setBadgeName(e.target.value)} className="h-11" /></Field>
        <Field label="Email" htmlFor="badge-email"><Input id="badge-email" value={badgeEmail} onChange={(e) => setBadgeEmail(e.target.value)} className="h-11" /></Field>
        <Field label="Company or college" htmlFor="badge-org"><Input id="badge-org" value={org} onChange={(e) => setOrg(e.target.value)} placeholder="Optional" className="h-11" /></Field>
        <Field label="Job title" htmlFor="badge-role"><Input id="badge-role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Optional" className="h-11" /></Field>
      </div>
    </Card>
  );
}

/** AirConference pass tier selector + badge attendee details form. */
export function ConferenceSelector({ event, tickets, onTicketsChange, onSummaryChange }) {
  const { user } = useAuth();
  const [passId, setPassId] = useState('standard');
  const priceLabel = event.price === 0 ? 'Free' : formatPrice(event.price);
  const pickPass = (p) => { setPassId(p.id); onSummaryChange?.(`${tickets} × ${p.name}`); };

  return (
    <div className="space-y-4">
      <Card className="p-6 rounded-12 space-y-3">
        <h2 className="m-0 text-20 font-semibold text-ink">Choose a pass</h2>
        {PASSES.map((p) => (
          <TierOptionRow
            key={p.id}
            option={p}
            active={p.id === passId}
            priceLabel={priceLabel}
            tickets={tickets}
            maxSeats={Math.max(1, event.seatsAvailable)}
            onPick={pickPass}
            onTicketsChange={(next) => { onTicketsChange(next); onSummaryChange?.(`${next} × ${p.name}`); }}
          />
        ))}
      </Card>
      <AttendeeDetailsCard user={user} />
    </div>
  );
}
