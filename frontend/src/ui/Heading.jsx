import { forwardRef } from 'react';
import { cx, layoutClass } from '../lib/cx.js';

/**
 * Responsive page heading (h1): 30px mobile / 40px desktop with tight tracking.
 * @param {{ className?: string }} props
 */
export const PageTitle = forwardRef(function PageTitle({ className, children, ...rest }, ref) {
  return (
    <h1
      ref={ref}
      className={cx(
        'm-0 font-semibold text-30 tracking-tight-08 md:text-40 md:tracking-tight-12 leading-[1.1] text-ink',
        layoutClass(className)
      )}
      {...rest}
    >
      {children}
    </h1>
  );
});

/**
 * Section heading (h2): 16px mobile / 18px desktop bold.
 * @param {{ className?: string }} props
 */
export const SectionTitle = forwardRef(function SectionTitle(
  { className, children, ...rest },
  ref
) {
  return (
    <h2
      ref={ref}
      className={cx('m-0 font-bold text-16 md:text-18 text-ink', layoutClass(className))}
      {...rest}
    >
      {children}
    </h2>
  );
});
