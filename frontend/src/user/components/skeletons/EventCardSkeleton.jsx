import { Skeleton } from '../../../ui/index.js';

/** Borderless AirHome-style skeleton placeholder matching EventCard. */
export function EventCardSkeleton() {
  return (
    <div className="min-w-0">
      <div className="w-full aspect-square rounded-16 overflow-hidden">
        <Skeleton className="w-full h-full" />
      </div>
      <div className="mt-3 space-y-2">
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3.5 w-3/5" />
        <Skeleton className="h-3.5 w-1/2" />
        <Skeleton className="h-4 w-16 pt-1" />
      </div>
    </div>
  );
}
