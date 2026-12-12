import { useEffect, useState } from 'react';
import { formatPrice } from '../../lib/format.js';
import { Button } from '../../ui/index.js';

const SLIDE_BG = [
  'bg-ink text-surface',
  'bg-brand-ink text-surface',
  'bg-ink-2 text-surface',
];

/** BookMyShow-style hero carousel with prev/next arrows and dot indicators. */
export function HeroCarousel({ slides, onAction }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % slides.length), 5000);
    return () => clearInterval(id);
  }, [slides.length]);

  if (!slides.length) return null;
  const active = slides[index % slides.length];
  const bg = SLIDE_BG[index % SLIDE_BG.length];

  const prev = () => setIndex((i) => (i - 1 + slides.length) % slides.length);
  const next = () => setIndex((i) => (i + 1) % slides.length);

  return (
    <section
      aria-label="Featured events"
      className={`relative flex min-h-[200px] items-center justify-between overflow-hidden rounded-16 px-12 py-8 md:px-14 ${bg}`}
    >
      <div className="max-w-[580px]">
        <span className="inline-block rounded-6 bg-surface/15 px-2.5 py-0.5 text-12 font-bold uppercase tracking-wider text-surface">
          {active.category} · Featured
        </span>
        <h1 className="mt-3 text-32 font-semibold tracking-tight-12 text-surface md:text-36">
          {active.name}
        </h1>
        <div className="mb-5 mt-2 text-15 text-field">
          {active.dateLabel} · {active.venue}, {active.city}
          {active.subLabel ? ` · ${active.subLabel}` : ''}
        </div>
        <Button
          variant="ghost"
          onClick={() => onAction(active)}
          className="border-0 bg-surface text-ink shadow-none hover:bg-canvas-alt"
        >
          {active.category === 'movie'
            ? `Select seats · from ${formatPrice(active.price)}`
            : `Book tickets · from ${formatPrice(active.price)}`}
        </Button>
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            onClick={prev}
            className="absolute left-3 top-1/2 grid h-9 w-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-surface/20 text-20 text-surface hover:bg-surface/30"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={next}
            className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-surface/20 text-20 text-surface hover:bg-surface/30"
          >
            ›
          </button>

          <div className="absolute bottom-3.5 left-1/2 flex -translate-x-1/2 gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={
                  i === index % slides.length
                    ? 'h-2 w-5 cursor-pointer rounded-full border-0 bg-surface p-0'
                    : 'h-2 w-2 cursor-pointer rounded-full border-0 bg-surface/40 p-0'
                }
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
