import { forwardRef } from 'react';
import { cx, layoutClass } from '../lib/cx.js';

const TONES = {
  ok: 'bg-success-soft text-success-ink',
  no: 'bg-danger-soft text-danger-ink',
  wa: 'bg-warning-soft text-warning-ink',
  ps: 'bg-chip text-badge-ink',
  neutral: 'bg-chip text-ink-2',
  brand: 'bg-brand-soft text-brand-ink',
};

/**
 * Status pill badge matching EventHub `.s` and tone classes (`.ok .no .wa .ps`).
 * @param {{ tone?: 'ok'|'no'|'wa'|'ps'|'brand', className?: string }} props
 */
export const Badge = forwardRef(function Badge({ tone = 'ps', className, children, ...rest }, ref) {
  return (
    <span
      ref={ref}
      className={cx(
        'inline-block py-[3px] px-2 rounded-6 text-12 font-bold',
        TONES[tone],
        layoutClass(className)
      )}
      {...rest}
    >
      {children}
    </span>
  );
});
