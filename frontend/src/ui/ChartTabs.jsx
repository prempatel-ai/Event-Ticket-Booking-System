import { cx } from '../lib/cx.js';

/** Split-header metric toggle tabs (matching production interactive chart header). */
export function ChartTabs({ options, value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={cx(
              'flex flex-1 flex-col justify-center gap-1 border-0 border-l border-solid border-line px-6 py-4 text-left cursor-pointer font-sans transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-[-2px]',
              active ? 'bg-canvas-alt' : 'bg-surface hover:bg-canvas-alt'
            )}
          >
            <span className="text-12 font-medium text-muted">{opt.label}</span>
            <span className="text-24 font-semibold tracking-tight leading-none text-ink">
              {opt.total}
            </span>
          </button>
        );
      })}
    </div>
  );
}
