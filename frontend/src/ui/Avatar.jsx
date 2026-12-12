import { forwardRef } from 'react';
import { cx, layoutClass } from '../lib/cx.js';

const SIZES = {
  40: 'w-10 h-10 font-bold text-14',
  36: 'w-9 h-9 font-semibold text-13',
};

/**
 * Circular admin initials avatar matching desktop (40px) and mobile (36px) tokens.
 * @param {{ initials: string, size?: 40|36, className?: string }} props
 */
export const Avatar = forwardRef(function Avatar({ initials, size = 40, className, ...rest }, ref) {
  return (
    <span
      ref={ref}
      className={cx(
        'rounded-full border border-solid border-field grid place-items-center text-ink',
        SIZES[size] ?? SIZES[40],
        layoutClass(className)
      )}
      {...rest}
    >
      {initials}
    </span>
  );
});
