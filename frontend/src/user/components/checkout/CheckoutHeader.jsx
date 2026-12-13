import { Link } from 'react-router-dom';
import { useAuth } from '../../../auth/useAuth.js';
import { cx } from '../../../lib/cx.js';
import { initials } from '../../../lib/format.js';
import { BrandLogo } from '../../../ui/index.js';

const STEPS = [
  { id: 1, label: '1. Select' },
  { id: 2, label: '2. Review' },
  { id: 3, label: '3. Pay' },
];

/** Top step-progress header shared across category booking flows. */
export function CheckoutHeader({ eventId, step }) {
  const { user } = useAuth();
  const badge = initials(user?.name || user?.email || 'U');

  return (
    <header className="sticky top-0 z-20 border-0 border-b border-solid border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        <div className="flex items-center gap-7">
          <Link to="/" className="no-underline" aria-label="EventHub Home">
            <BrandLogo size="sm" />
          </Link>
          <Link to={`/events/${eventId}`} className="text-14 font-semibold text-brand no-underline hover:underline">
            Back to event
          </Link>
        </div>
        <nav aria-label="Checkout steps" className="flex items-center">
          {STEPS.map((s) => (
            <div
              key={s.id}
              className={cx(
                'px-5 pt-1 pb-2 text-14 font-semibold border-0 border-b-2 border-solid',
                step === s.id ? 'border-brand text-brand' : 'border-line text-muted'
              )}
            >
              {s.label}
            </div>
          ))}
        </nav>
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-14 font-semibold text-ink">
          {badge}
        </div>
      </div>
    </header>
  );
}
