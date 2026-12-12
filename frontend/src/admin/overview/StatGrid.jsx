import { cx } from '../../lib/cx.js';
import { Card, StatCard } from '../../ui/index.js';

/**
 * Four-KPI stat strip (4 columns on desktop, 2x2 grid on mobile).
 * @param {{ stats: { label: string, value: string, caption: string }[], compact?: boolean }} props
 */
export function StatGrid({ stats, compact = false }) {
  if (compact) {
    return (
      <Card padding="none" className="grid grid-cols-2">
        {stats.map((s, idx) => (
          <StatCard
            key={s.label}
            {...s}
            compact
            className={cx(
              idx >= 2 && 'border-0 border-t border-solid border-line-soft',
              idx % 2 === 1 && 'border-0 border-l border-solid border-line-soft'
            )}
          />
        ))}
      </Card>
    );
  }
  return (
    <Card padding="none" className="grid grid-cols-4 py-2">
      {stats.map((s, idx) => (
        <StatCard
          key={s.label}
          {...s}
          className={idx > 0 ? 'border-0 border-l border-solid border-line-soft' : undefined}
        />
      ))}
    </Card>
  );
}
