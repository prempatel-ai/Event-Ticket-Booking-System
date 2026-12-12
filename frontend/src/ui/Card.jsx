import { forwardRef } from 'react';
import { cx, layoutClass } from '../lib/cx.js';

const PADDINGS = { lg: 'p-6', md: 'p-4', none: 'p-0' };

/**
 * White bordered surface card matching EventHub `.c` card tokens.
 * @param {{ padding?: 'lg'|'md'|'none', as?: React.ElementType, className?: string }} props
 */
export const Card = forwardRef(function Card(
  { padding = 'lg', as: Component = 'div', className, children, ...rest },
  ref
) {
  return (
    <Component
      ref={ref}
      className={cx(
        'bg-surface border border-solid border-line rounded-12 box-border',
        PADDINGS[padding],
        layoutClass(className)
      )}
      {...rest}
    >
      {children}
    </Component>
  );
});
