import { cx, layoutClass } from '../lib/cx.js';

const TEXT_WIDTHS = ['w-full', 'w-5/6', 'w-3/5'];

/**
 * Animated opacity-pulse placeholder block hidden from assistive technology.
 * @param {{ className?: string }} props
 */
export function Skeleton({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cx('bg-chip rounded-8 animate-skeleton-pulse motion-reduce:animate-none', layoutClass(className))}
    />
  );
}

/**
 * Stack of skeleton text bars cycling 100%, 85%, and 60% widths.
 * @param {{ lines?: number, className?: string }} props
 */
export function SkeletonText({ lines = 3, className }) {
  return (
    <div className={cx('space-y-2', layoutClass(className))}>
      {Array.from({ length: lines }, (_, idx) => (
        <Skeleton key={idx} className={cx('h-4 rounded-6', TEXT_WIDTHS[idx % TEXT_WIDTHS.length])} />
      ))}
    </div>
  );
}

/**
 * Accessible loading status container announcing skeleton placeholders.
 * @param {{ label?: string, children: import('react').ReactNode, className?: string }} props
 */
export function SkeletonGroup({ label = 'Loading', children, className }) {
  return (
    <div role="status" aria-busy="true" className={layoutClass(className)}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
