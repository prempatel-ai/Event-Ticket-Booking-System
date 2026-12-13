import { Card, Skeleton, SkeletonGroup, SkeletonText } from '../../../ui/index.js';

/** Skeleton placeholder matching category Select & Review checkout layout. */
export function CheckoutSkeleton() {
  return (
    <SkeletonGroup label="Loading checkout">
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-8 w-72 max-w-full" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-start">
          <Card className="p-6 rounded-12 space-y-5 lg:col-span-2">
            <Skeleton className="h-10 w-3/4 mx-auto rounded-8" />
            <Skeleton className="h-56 w-full rounded-12" />
            <SkeletonText lines={2} />
          </Card>
          <Card className="p-6 rounded-12 space-y-4">
            <Skeleton className="h-36 w-full rounded-12" />
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-10 w-full rounded-8" />
            <Skeleton className="h-12 w-full rounded-10" />
          </Card>
        </div>
      </div>
    </SkeletonGroup>
  );
}
