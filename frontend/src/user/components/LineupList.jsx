import { Badge, Card, SectionTitle } from '../../ui/index.js';

/** Ordered text-only lineup section for EventPage. */
export function LineupList({ lineup }) {
  if (!lineup || lineup.length === 0) return null;
  return (
    <section className="space-y-3">
      <SectionTitle>Lineup</SectionTitle>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {lineup.map((member) => (
          <Card key={member.id ?? member.name} className="p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-14 font-semibold text-ink">{member.name}</span>
              <Badge tone="ps">{member.roleLabel}</Badge>
            </div>
            {member.description && <p className="text-13 text-muted">{member.description}</p>}
          </Card>
        ))}
      </div>
    </section>
  );
}
