import { apiUrl } from '../../api/http.js';
import { initials } from '../../lib/format.js';
import { Badge, SectionTitle } from '../../ui/index.js';

function PerformerAvatar({ member }) {
  if (member.hasPhoto && member.photoUrl) {
    return (
      <img
        src={apiUrl(member.photoUrl)}
        alt={member.name}
        className="h-12 w-12 shrink-0 rounded-full object-cover border border-line"
      />
    );
  }
  return (
    <div className="h-12 w-12 shrink-0 rounded-full bg-canvas-alt text-ink flex items-center justify-center text-14 font-bold">
      {initials(member.name)}
    </div>
  );
}

/** Ordered cast / artists / speakers section driven by category blueprint heading. */
export function LineupList({ lineup, heading = 'Lineup', category }) {
  if (!lineup || lineup.length === 0) return null;
  return (
    <section className="space-y-4">
      <SectionTitle className="text-22">{heading}</SectionTitle>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {lineup.map((member) => {
          const roleTag = category === 'movie' && member.role === 'performer' ? 'Cast' : member.roleLabel;
          return (
            <div
              key={member.id ?? member.name}
              className="flex items-start gap-3.5 rounded-12 border border-line bg-surface p-4"
            >
              <PerformerAvatar member={member} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-15 font-semibold text-ink truncate">{member.name}</span>
                  <Badge tone="ps">{roleTag}</Badge>
                </div>
                {member.description && <p className="m-0 text-13 text-muted leading-snug">{member.description}</p>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
