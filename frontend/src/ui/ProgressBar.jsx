import { forwardRef } from 'react';
import { cx, layoutClass } from '../lib/cx.js';

const TONES = { brand: 'bg-brand', warning: 'bg-warning', danger: 'bg-danger' };

/**
 * Horizontal progress bar matching EventHub `.bar` tokens with clamped ARIA values.
 * @param {{ value: number, max?: number, width?: number|string, tone?: 'brand' | 'warning' | 'danger', label: string, className?: string }} props
 */
export const ProgressBar = forwardRef(function ProgressBar(
  { value, max = 100, width = 110, tone = 'brand', label, className, ...rest },
  ref
) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(safeMax, Math.max(0, value));
  const pct = (clamped / safeMax) * 100;
  const trackWidth = typeof width === 'number' ? `${width}px` : width;
  return (
    <div
      ref={ref}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={clamped}
      style={{ width: trackWidth }}
      className={cx('h-1.5 bg-line rounded-9 overflow-hidden', layoutClass(className))}
      {...rest}
    >
      <span
        className={cx('block h-full rounded-9', TONES[tone] || TONES.brand)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
});
