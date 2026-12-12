import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { cx, layoutClass } from '../lib/cx.js';

const LINK_BASE =
  'text-brand-ink font-bold no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2';

/**
 * Brand text link rendering React Router Link for internal routes or anchor otherwise.
 * @param {{ to?: string, href?: string, className?: string }} props
 */
export const TextLink = forwardRef(function TextLink(
  { to, href, className, children, ...rest },
  ref
) {
  const classes = cx(LINK_BASE, layoutClass(className));
  const internalTarget = to ?? (href?.startsWith('/') ? href : null);
  if (internalTarget) {
    return (
      <Link ref={ref} to={internalTarget} className={classes} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <a ref={ref} href={href} className={classes} {...rest}>
      {children}
    </a>
  );
});
