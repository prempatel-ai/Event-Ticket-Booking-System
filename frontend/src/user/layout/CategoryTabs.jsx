import { cx } from '../../lib/cx.js';
import { CATEGORIES, CATEGORY_LABELS } from '../model/eventModel.js';

/** Horizontal category links with 2px brand underline flush with bar bottom border. */
export function CategoryTabs({ value, onChange }) {
  return (
    <nav aria-label="Event categories" className="border-b border-line bg-surface">
      <div className="mx-auto flex h-12 max-w-[1200px] items-stretch gap-6 overflow-x-auto px-4 sm:px-6">
        {CATEGORIES.map((cat) => {
          const active = value === cat;
          const href = cat === 'all' ? '/' : `/?category=${cat}`;
          return (
            <a
              key={cat}
              href={href}
              aria-current={active ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                onChange(cat);
              }}
              className={cx(
                'inline-flex items-center shrink-0 border-b-2 text-15 font-semibold no-underline -mb-px transition-colors',
                active ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink'
              )}
            >
              {CATEGORY_LABELS[cat]}
            </a>
          );
        })}
      </div>
    </nav>
  );
}
