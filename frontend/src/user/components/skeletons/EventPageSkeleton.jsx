import { Card, Skeleton, SkeletonGroup, SkeletonText } from '../../../ui/index.js';

/** Skeleton placeholder matching EventPage two-column layout. */
export function EventPageSkeleton() {
  return (
    <SkeletonGroup label="Loading event">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Skeleton className="h-48 w-full rounded-8" />
          <SkeletonText lines={3} />
        </div>
        <Card className="p-5 space-y-4">
          <Skeleton className="h-7 w-24 rounded-6" />
          <Skeleton className="h-10 w-full rounded-8" />
        </Card>
      </div>
    </SkeletonGroup>
  );
}
