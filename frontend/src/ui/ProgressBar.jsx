import { forwardRef } from 'react';
import { cx, layoutClass } from '../lib/cx.js';

/**
 * Horizontal progress bar matching EventHub `.bar` tokens with clamped ARIA values.
 * @param {{ value: number, max?: number, width?: number|string, label: string, className?: string }} props
 */
export const ProgressBar = forwardRef(function ProgressBar(
  { value, max = 100, width = 110, label, className, ...rest },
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
      <span className="block h-1.5 rounded-9 bg-brand" style={{ width: `${pct}%` }} />
    </div>
  );
});
