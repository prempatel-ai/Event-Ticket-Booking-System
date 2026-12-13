import { Card, Skeleton, SkeletonGroup } from '../../../ui/index.js';

/** Skeleton placeholder matching AirTicket confirmed booking page. */
export function TicketSkeleton() {
  return (
    <SkeletonGroup label="Loading booking">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-3 items-start">
        <Card className="p-6 rounded-16 space-y-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-5 w-28" />
          </div>
          <Skeleton className="h-40 w-full rounded-12" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-64" />
            <Skeleton className="h-4 w-48" />
          </div>
          <div className="border-t border-line pt-4 flex justify-between">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-12" />
          </div>
        </Card>
        <Card className="p-6 rounded-16 shadow-seg space-y-3">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-12 w-full rounded-10" />
          <Skeleton className="h-12 w-full rounded-10" />
        </Card>
      </div>
    </SkeletonGroup>
  );
}
