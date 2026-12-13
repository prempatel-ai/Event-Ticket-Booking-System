import { cx } from '../../lib/cx.js';
import { Icon } from '../../ui/index.js';
import { CATEGORIES, CATEGORY_LABELS } from '../model/eventModel.js';

const CATEGORY_ICONS = {
  all: 'grid',
  concert: 'music',
  comedy: 'mic',
  theatre: 'masks',
  sports: 'trophy',
  movie: 'film',
  conference: 'monitor',
};

/** Centered AirHome category icon tabs with 2px underline indicator. */
export function CategoryTabs({ value, onChange }) {
  return (
    <nav aria-label="Event categories" className="bg-surface">
      <div className="no-scrollbar mx-auto flex max-w-[1280px] justify-start md:justify-center gap-5 sm:gap-9 md:gap-11 overflow-x-auto px-4 sm:px-10">
        {CATEGORIES.map((cat) => {
          const active = value === cat;
          const href = cat === 'all' ? '/' : `/?category=${cat}`;
          return (
            <a
              key={cat}
              href={href}
              aria-current={active ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); onChange(cat); }}
              className={cx(
                'flex flex-none flex-col items-center justify-center gap-1 sm:gap-1.5 min-h-[56px] sm:min-h-[64px] py-1.5 sm:py-2 px-0.5 border-0 border-b-2 border-solid text-12 sm:text-13 font-semibold no-underline transition-colors',
                active ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
              )}
            >
              <Icon name={CATEGORY_ICONS[cat] || 'grid'} size={22} />
              <span>{CATEGORY_LABELS[cat]}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}
