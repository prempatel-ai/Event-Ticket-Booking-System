import { forwardRef } from 'react';
import { cx, layoutClass } from '../lib/cx.js';

/** Scrollable data table wrapper matching EventHub table cell and border tokens. */
export const Table = forwardRef(function Table(
  { caption, wide = false, className, children, ...rest },
  ref
) {
  return (
    <div className={cx('overflow-x-auto', layoutClass(className))}>
      <table ref={ref} className={cx('w-full border-collapse', wide && 'min-w-[980px]')} {...rest}>
        {caption && <caption className="sr-only">{caption}</caption>}
        {children}
      </table>
    </div>
  );
});

/** Table header section wrapper. */
export const Thead = ({ children, ...rest }) => <thead {...rest}>{children}</thead>;

/** Table row wrapper. */
export const Tr = ({ children, ...rest }) => <tr {...rest}>{children}</tr>;

/** Column header cell with default scope="col". */
export const Th = ({ scope = 'col', align = 'left', className, children, ...rest }) => (
  <th
    scope={scope}
    className={cx(
      'py-3.5 px-2.5 text-12 text-muted font-semibold border-0 border-b border-solid border-line-soft',
      align === 'right' ? 'text-right' : 'text-left',
      layoutClass(className)
    )}
    {...rest}
  >
    {children}
  </th>
);

/** Standard table data cell. */
export const Td = ({ align = 'left', className, children, ...rest }) => (
  <td
    className={cx(
      'py-3.5 px-2.5 text-14 border-0 border-b border-solid border-line-soft',
      align === 'right' ? 'text-right' : 'text-left',
      layoutClass(className)
    )}
    {...rest}
  >
    {children}
  </td>
);
