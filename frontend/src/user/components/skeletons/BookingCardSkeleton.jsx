import { Card, Skeleton, SkeletonGroup, SkeletonText } from '../../../ui/index.js';

/** Skeleton placeholder matching BookingsPage list. */
export function BookingCardSkeleton({ count = 3 }) {
  return (
    <SkeletonGroup label="Loading bookings" className="space-y-3">
      {Array.from({ length: count }, (_, idx) => (
        <Card key={idx} className="p-5 flex items-center justify-between gap-4">
          <div className="flex-1">
            <SkeletonText lines={3} />
          </div>
          <Skeleton className="h-9 w-24 rounded-8" />
        </Card>
      ))}
    </SkeletonGroup>
  );
}
