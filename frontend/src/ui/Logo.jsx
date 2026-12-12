import { forwardRef } from 'react';
import { cx, layoutClass } from '../lib/cx.js';

const VARIANTS = {
  40: {
    wrap: 'flex items-center gap-3 font-semibold text-ink',
    tile: 'w-10 h-10 rounded-10 bg-ink text-surface grid place-items-center text-14',
    wordmark: 'text-22',
  },
  32: {
    wrap: 'flex items-center gap-2.5 font-semibold text-ink',
    tile: 'w-8 h-8 rounded-8 bg-ink text-surface grid place-items-center text-12',
    wordmark: 'text-17',
  },
};

/**
 * EventHub brand mark ("EH" tile + optional EventHub wordmark) at desktop (40) or mobile (32) size.
 * @param {{ size?: 40|32, collapsed?: boolean, className?: string }} props
 */
export const Logo = forwardRef(function Logo(
  { size = 40, collapsed = false, className, ...rest },
  ref
) {
  const styles = VARIANTS[size] ?? VARIANTS[40];
  return (
    <div ref={ref} className={cx(styles.wrap, layoutClass(className))} {...rest}>
      <span className={styles.tile}>EH</span>
      {!collapsed && <span className={styles.wordmark}>EventHub</span>}
    </div>
  );
});
