import { Card, SectionTitle } from '../../ui/index.js';

function ConcertLayout() {
  return (
    <div className="space-y-2.5 flex flex-col items-center">
      <div className="w-3/4 rounded-8 bg-ink py-2 text-center text-13 font-semibold text-surface">Stage</div>
      <div className="w-1/2 rounded-10 border border-brand bg-brand-soft py-3 text-center text-13 font-semibold text-brand">Fan pit</div>
      <div className="w-4/5 rounded-10 border border-line bg-canvas py-4 text-center text-13 font-semibold text-ink">General standing</div>
      <div className="w-full rounded-10 border border-line bg-canvas py-2.5 text-center text-13 font-semibold text-muted">Balcony seating</div>
    </div>
  );
}

function ComedyLayout() {
  return (
    <div className="space-y-4">
      <div className="mx-auto w-3/4 rounded-8 bg-ink py-2 text-center text-13 font-semibold text-surface">Comic stage</div>
      <div className="grid grid-cols-4 gap-3">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
          <div key={n} className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-brand bg-surface text-11 font-bold text-ink">
            T{n}
          </div>
        ))}
      </div>
    </div>
  );
}

function SportsLayout() {
  return (
    <div className="grid grid-cols-3 gap-2.5 items-center text-center text-12 font-semibold">
      <div className="col-start-2 rounded-10 border border-line bg-canvas py-3 text-ink">North stand</div>
      <div className="col-start-1 row-start-2 rounded-10 border border-line bg-canvas py-6 text-ink">West stand</div>
      <div className="col-start-2 row-start-2 flex h-24 items-center justify-center rounded-12 bg-success-ink text-14 font-bold text-surface">Pitch</div>
      <div className="col-start-3 row-start-2 rounded-10 border border-line bg-canvas py-6 text-ink">East stand</div>
      <div className="col-start-2 row-start-3 rounded-10 border border-line bg-canvas py-3 text-ink">South stand</div>
    </div>
  );
}

function ConferenceLayout() {
  return (
    <div className="space-y-2.5 text-center text-13 font-semibold">
      <div className="mx-auto w-3/4 rounded-8 bg-ink py-2 text-surface">Main keynote stage</div>
      <div className="grid grid-cols-3 gap-2.5 pt-1">
        <div className="rounded-10 border border-line bg-canvas py-3 text-ink">Standard hall</div>
        <div className="rounded-10 border border-brand bg-brand-soft py-3 text-brand">Workshop rooms</div>
        <div className="rounded-10 border border-line bg-canvas py-3 text-ink">Networking lounge</div>
      </div>
    </div>
  );
}

function SeatTierLayout({ isMovie }) {
  const tiers = isMovie ? ['Recliner', 'Executive'] : ['Front stalls', 'Rear stalls'];
  return (
    <div className="space-y-3 text-center">
      {!isMovie && <div className="mx-auto w-3/4 rounded-8 bg-ink py-2 text-13 font-semibold text-surface">Stage</div>}
      {tiers.map((tier) => (
        <div key={tier} className="rounded-10 border border-line bg-canvas py-2.5 px-3">
          <div className="text-12 font-semibold text-ink mb-2">{tier}</div>
          <div className="flex justify-center gap-1.5">
            {Array.from({ length: 8 }, (_, idx) => (
              <span key={idx} className="h-4 w-5 rounded-4 border border-brand bg-surface" />
            ))}
          </div>
        </div>
      ))}
      {isMovie && (
        <div className="mx-auto w-3/5 border-0 border-t-4 border-solid border-brand-light pt-2 text-12 text-muted">
          All eyes this way · Screen
        </div>
      )}
    </div>
  );
}

/** Category-specific stage/screen/pitch venue layout preview for EventPage. */
export function VenueLayoutPreview({ category }) {
  return (
    <section className="space-y-3">
      <SectionTitle className="text-22">Venue layout</SectionTitle>
      <Card className="p-5 rounded-16">
        {category === 'concert' && <ConcertLayout />}
        {category === 'comedy' && <ComedyLayout />}
        {category === 'sports' && <SportsLayout />}
        {category === 'conference' && <ConferenceLayout />}
        {(category === 'theatre' || category === 'movie') && <SeatTierLayout isMovie={category === 'movie'} />}
      </Card>
    </section>
  );
}
