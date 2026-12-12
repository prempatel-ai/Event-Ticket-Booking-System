import { cx, filterChipClasses } from '../lib/cx.js';
import { nextRadioIndex } from '../lib/focusTrap.js';
import { Badge } from './Badge.jsx';

function ChipCount({ variant, count }) {
  if (count === undefined) return null;
  return variant === 'underline' ? (
    <Badge tone="ps">{count}</Badge>
  ) : (
    <span className="font-medium opacity-80">{count}</span>
  );
}

/**
 * Status or category filter chips (`underline` tabs on desktop or `pills` on mobile).
 * @param {{ options: { value: string, label: string, count?: number }[], value: string, onChange: (v: string) => void, label: string, variant?: 'underline' | 'pills', className?: string }} props
 */
export function FilterChips({ options, value, onChange, label, variant = 'underline', className }) {
  const activeIdx = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const onKeyDown = (e) => {
    const next = nextRadioIndex(e.key, activeIdx, options.length);
    if (next >= 0) {
      e.preventDefault();
      onChange(options[next].value);
    }
  };
  const cls =
    variant === 'underline'
      ? 'flex gap-7 border-0 border-b border-solid border-line'
      : 'flex gap-2 overflow-hidden';
  return (
    <div role="radiogroup" aria-label={label} className={cx(cls, className)}>
      {options.map((opt, idx) => (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={opt.value === value}
          tabIndex={idx === activeIdx ? 0 : -1}
          onClick={() => onChange(opt.value)}
          onKeyDown={onKeyDown}
          className={filterChipClasses(variant, opt.value === value)}
        >
          {opt.label}
          <ChipCount variant={variant} count={opt.count} />
        </button>
      ))}
    </div>
  );
}
