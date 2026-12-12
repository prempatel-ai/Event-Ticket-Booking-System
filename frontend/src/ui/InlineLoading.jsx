import { cx } from '../lib/cx.js';

/**
 * Muted inline loading indicator.
 * @param {{ label?: string, className?: string }} props
 */
export function InlineLoading({ label = 'Loading…', className }) {
  return (
    <div role="status" className={cx('py-6 text-14 text-muted', className)}>
      {label}
    </div>
  );
}
