import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../lib/topbarSlot.jsx';
import { Button, Card, Input, Muted, SectionTitle } from '../../ui/index.js';

const GUIDES = [
  {
    title: 'Starting gate check-in & notifying guests',
    body: 'Open Overview or Gate check-in, select the event, and click Start gate check-in. All confirmed ticket holders receive an in-app notification immediately.',
    to: '/admin/check-in',
    cta: 'Go to Gate check-in',
  },
  {
    title: 'Scanning QR tickets on mobile',
    body: 'Open Gate check-in on your phone, tap Start camera, and hold the guest QR ticket inside the frame. You can also switch to Enter code to look up by booking reference.',
    to: '/admin/check-in',
    cta: 'Open scanner',
  },
  {
    title: 'Editing events, adding seats & cover photos',
    body: 'Select any event in Events to update venue details, add seat inventory atomically, or upload and promote cover images.',
    to: '/admin/events',
    cta: 'Manage events',
  },
  {
    title: 'Tracking cancellations & refunds',
    body: 'All guest cancellations and organizer event deletions are logged in real time on the Activity feed and Bookings table.',
    to: '/admin/activity',
    cta: 'View activity',
  },
];

/** Admin Help center with searchable operator runbooks. */
export function AdminHelpPage() {
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const filtered = q
    ? GUIDES.filter((g) => `${g.title} ${g.body}`.toLowerCase().includes(q))
    : GUIDES;

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <PageHeader title="Help center" />

      <div className="max-w-md">
        <Input
          aria-label="Search help guides"
          leadingIcon="search"
          placeholder="Search runbooks, check-in, events…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((g) => (
          <Card key={g.title} className="flex flex-col justify-between gap-4">
            <div>
              <SectionTitle>{g.title}</SectionTitle>
              <Muted size={13} className="mt-1.5 leading-relaxed">
                {g.body}
              </Muted>
            </div>
            <div>
              <Button as={Link} to={g.to} variant="ghost" size="sm" className="no-underline">
                {g.cta}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
