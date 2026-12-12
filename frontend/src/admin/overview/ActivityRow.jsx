import { Badge, Icon, Muted } from '../../ui/index.js';

const TYPE_VISUAL = {
  booking: { icon: 'receipt', bg: 'bg-brand-soft', fg: 'text-brand' },
  rejected_scan: { icon: 'scan', bg: 'bg-warning-soft', fg: 'text-warning-ink' },
  cancellation: { icon: 'xCircle', bg: 'bg-danger-soft', fg: 'text-danger-deep' },
  seats: { icon: 'plus', bg: 'bg-success-tint', fg: 'text-success-ink' },
  event: { icon: 'calendar', bg: 'bg-violet-soft', fg: 'text-violet-ink' },
};

/**
 * Single row in the Overview recent activity feed.
 * @param {{ item: import('../../api/types.js').ActivityItem, compact?: boolean }} props
 */
export function ActivityRow({ item, compact = false }) {
  const vis = TYPE_VISUAL[item.type] || TYPE_VISUAL.event;
  return (
    <div
      className={
        compact
          ? 'flex gap-3 items-start py-3.5 border-0 border-t border-solid border-line-soft'
          : 'flex gap-4 items-start py-4 border-0 border-t border-solid border-line-soft'
      }
    >
      <span
        className={`w-10 h-10 rounded-10 ${vis.bg} ${vis.fg} grid place-items-center flex-none`}
      >
        <Icon name={vis.icon} size={20} label={compact ? item.badge : undefined} />
      </span>
      <div className="flex-1 min-w-0">
        <div className={compact ? 'text-14' : 'text-15'}>
          <b>{item.actor}</b> {compact && item.actionMobile ? item.actionMobile : item.action}
        </div>
        <Muted size={13} className="mt-0.5">
          {compact ? item.detailMobile : item.detail}
        </Muted>
      </div>
      {compact ? (
        <Muted size={12} className="flex-none whitespace-nowrap">
          {item.relTimeMobile}
        </Muted>
      ) : (
        <div className="flex items-center gap-4 flex-none">
          <Badge tone={item.tone}>{item.badge}</Badge>
          <div className="text-right min-w-20">
            <div className="text-13 font-semibold">{item.relTime}</div>
            <Muted size={12}>{item.clockTime}</Muted>
          </div>
        </div>
      )}
    </div>
  );
}
