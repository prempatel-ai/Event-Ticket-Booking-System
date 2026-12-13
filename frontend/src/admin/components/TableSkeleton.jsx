import { Skeleton } from '../../ui/index.js';

/** Reusable skeleton loader for admin tables, cards, and overview loading states. */
export function TableSkeleton({ rows = 5, label = 'Loading…' }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-3 py-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="grid grid-cols-[40px_1.6fr_1fr_0.8fr_0.8fr] items-center gap-4 rounded-10 border border-solid border-line-soft bg-surface p-3.5"
        >
          <Skeleton className="h-10 w-10 rounded-10" />
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-3/4 rounded-6" />
            <Skeleton className="h-3 w-1/2 rounded-6" />
          </div>
          <Skeleton className="h-4 w-20 rounded-6" />
          <Skeleton className="h-4 w-16 rounded-6" />
          <Skeleton className="h-6 w-20 rounded-6" />
        </div>
      ))}
    </div>
  );
}
