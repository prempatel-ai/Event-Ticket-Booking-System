import { cx } from '../lib/cx.js';
import { Muted } from './Muted.jsx';

/**
 * Single KPI stat cell used inside the Overview stats grid.
 * @param {{ label: string, value: string, caption: string, compact?: boolean, className?: string }} props
 */
export function StatCard({ label, value, caption, compact = false, className }) {
  return (
    <div className={cx(compact ? 'p-4' : 'py-[18px] px-6', className)}>
      <Muted size={compact ? 13 : 14}>{label}</Muted>
      <div
        className={cx(
          'font-semibold text-ink',
          compact ? 'text-28 tracking-tight my-0.5' : 'text-36'
        )}
      >
        {value}
      </div>
      <Muted size={compact ? 12 : 14}>{caption}</Muted>
    </div>
  );
}
