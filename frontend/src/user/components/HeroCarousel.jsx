import { useEffect, useState } from 'react';
import { formatPrice } from '../../lib/format.js';
import { Button } from '../../ui/index.js';

const SLIDE_BG = ['bg-ink text-surface', 'bg-brand-ink text-surface', 'bg-ink-2 text-surface'];

function SlideCard({ slide, bgClass, isCenter, onAction }) {
  return (
    <div
      className={`relative flex min-h-[210px] flex-col justify-center overflow-hidden rounded-12 px-8 py-6 transition-opacity ${bgClass} ${
        isCenter ? 'opacity-100' : 'hidden opacity-55 md:flex'
      }`}
    >
      {slide.imageUrl && (
        <img
          src={slide.imageUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
        />
      )}
      <div className="relative z-10">
      <h1 className="m-0 text-28 font-semibold tracking-tight-12 text-surface md:text-32">
        {slide.name}
      </h1>
      <div className="mb-4 mt-1.5 truncate text-14 text-field">
        {slide.dateLabel} · {slide.venue}, {slide.city}
      </div>
      {isCenter && (
        <div>
          <Button
            variant="ghost"
            onClick={() => onAction(slide)}
            className="min-h-10 border-0 bg-surface text-ink shadow-none hover:bg-canvas-alt"
          >
            {slide.category === 'movie'
              ? `Select seats · from ${formatPrice(slide.price)}`
              : `Book tickets · from ${formatPrice(slide.price)}`}
          </Button>
        </div>
      )}
      </div>
    </div>
  );
}

/** BookMyShow-style center-peek hero carousel with prev/next arrows and dots. */
export function HeroCarousel({ slides, onAction }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % slides.length), 5000);
    return () => clearInterval(id);
  }, [slides.length]);

  if (!slides.length) return null;
  const n = slides.length;
  const cur = index % n;
  const prevIdx = (cur - 1 + n) % n;
  const nextIdx = (cur + 1) % n;

  const prev = () => setIndex(prevIdx);
  const next = () => setIndex(nextIdx);

  return (
    <section
      aria-label="Featured events"
      style={{ width: '100vw', marginLeft: 'calc(50% - 50vw)' }}
      className="relative overflow-hidden"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_minmax(0,960px)_1fr]">
        <div className="hidden overflow-hidden md:flex md:justify-end">
          <div className="w-[420px] shrink-0">
            <SlideCard
              slide={slides[prevIdx]}
              bgClass={SLIDE_BG[prevIdx % SLIDE_BG.length]}
              isCenter={false}
              onAction={onAction}
            />
          </div>
        </div>

        <SlideCard
          slide={slides[cur]}
          bgClass={SLIDE_BG[cur % SLIDE_BG.length]}
          isCenter
          onAction={onAction}
        />

        <div className="hidden overflow-hidden md:block">
          <div className="w-[380px]">
            <SlideCard
              slide={slides[nextIdx]}
              bgClass={SLIDE_BG[nextIdx % SLIDE_BG.length]}
              isCenter={false}
              onAction={onAction}
            />
          </div>
        </div>
      </div>

      {n > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            onClick={prev}
            className="absolute left-3 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-ink/60 text-20 text-surface hover:bg-ink/80"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={next}
            className="absolute right-3 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-ink/60 text-20 text-surface hover:bg-ink/80"
          >
            ›
          </button>

          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={
                  i === cur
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
