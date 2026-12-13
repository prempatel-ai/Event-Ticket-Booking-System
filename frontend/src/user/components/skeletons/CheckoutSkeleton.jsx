import { Card, Skeleton, SkeletonGroup, SkeletonText } from '../../../ui/index.js';

/** Skeleton placeholder matching CheckoutPage review card. */
export function CheckoutSkeleton() {
  return (
    <SkeletonGroup label="Loading checkout">
      <Card className="p-6 space-y-5 max-w-xl">
        <SkeletonText lines={2} />
        <Skeleton className="h-10 w-full rounded-8" />
        <Skeleton className="h-10 w-full rounded-8" />
      </Card>
    </SkeletonGroup>
  );
}
