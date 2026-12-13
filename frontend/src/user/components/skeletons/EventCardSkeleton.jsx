import { Card, Skeleton, SkeletonText } from '../../../ui/index.js';

/** Skeleton placeholder matching EventCard outer frame and spacing. */
export function EventCardSkeleton() {
  return (
    <Card className="h-full flex flex-col justify-between p-4">
      <div className="space-y-3">
        <Skeleton className="h-36 w-full rounded-8" />
        <Skeleton className="h-3.5 w-28 rounded-6" />
        <SkeletonText lines={2} />
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
        <Skeleton className="h-4 w-16 rounded-6" />
        <Skeleton className="h-3.5 w-14 rounded-6" />
      </div>
    </Card>
  );
}
