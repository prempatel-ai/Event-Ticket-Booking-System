import { forwardRef } from 'react';
import { cx, layoutClass } from '../lib/cx.js';

const SIZES = { lg: 'text-17', md: 'text-14', sm: 'text-13', xs: 'text-12' };

/**
 * Secondary muted text matching EventHub `.m` tokens across size variants.
 * @param {{ size?: 'lg'|'md'|'sm'|'xs', as?: React.ElementType, className?: string }} props
 */
export const Muted = forwardRef(function Muted(
  { size = 'md', as: Component = 'div', className, children, ...rest },
  ref
) {
  return (
    <Component
      ref={ref}
      className={cx('text-muted', SIZES[size], layoutClass(className))}
      {...rest}
    >
      {children}
    </Component>
  );
});
