import { forwardRef } from 'react';
import { cx, layoutClass } from '../lib/cx.js';

/**
 * Decorative green live status dot matching EventHub `.live` status indicator.
 * @param {{ className?: string }} props
 */
export const LiveDot = forwardRef(function LiveDot({ className, ...rest }, ref) {
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={cx('text-live', layoutClass(className))}
      {...rest}
    >
      ●
    </span>
  );
});
