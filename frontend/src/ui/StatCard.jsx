import { cx } from '../lib/cx.js';
import { Muted } from './Muted.jsx';

/**
 * Single KPI stat cell used inside the Overview stats grid.
 * @param {{ label: string, value: string, caption: string, compact?: boolean, className?: string }} props
 */
export function StatCard({ label, value, caption, compact = false, className }) {
  return (
    <div className={cx(compact ? 'p-4' : 'py-5 px-6', className)}>
      <Muted size={compact ? 12 : 13} className="font-medium">
        {label}
      </Muted>
      <div
        className={cx(
          'font-semibold text-ink tracking-tight leading-none',
          compact ? 'text-28 my-1' : 'text-32 my-2'
        )}
      >
        {value}
      </div>
      <Muted size={compact ? 12 : 13}>{caption}</Muted>
    </div>
  );
}
