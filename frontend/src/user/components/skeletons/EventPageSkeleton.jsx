import { Card, Skeleton, SkeletonGroup, SkeletonText } from '../../../ui/index.js';

function GallerySkeleton() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 rounded-16 overflow-hidden">
      <div className="col-span-2 md:row-span-2">
        <Skeleton className="w-full h-full min-h-64 rounded-none" />
      </div>
      {[1, 2, 3, 4].map((idx) => (
        <div key={idx}>
          <Skeleton className="w-full h-full min-h-36 rounded-none" />
        </div>
      ))}
    </div>
  );
}

function TicketBoxSkeleton() {
  return (
    <Card className="p-6 rounded-16 shadow-seg space-y-4">
      <div className="space-y-2 pb-3 border-b border-line">
        <Skeleton className="h-4 w-40 rounded-6" />
        <Skeleton className="h-3.5 w-48 rounded-6" />
      </div>
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-7 w-28 rounded-6" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
      <div className="border-t border-line pt-4 flex items-center justify-between">
        <Skeleton className="h-4 w-16 rounded-6" />
        <Skeleton className="h-9 w-24 rounded-8" />
      </div>
      <Skeleton className="h-12 w-full rounded-8" />
    </Card>
  );
}

/** Skeleton placeholder matching AirEvent detail page (title, 5-tile gallery, facts, description, lineup, ticket box). */
export function EventPageSkeleton() {
  return (
    <SkeletonGroup label="Loading event">
      <div className="space-y-6">
        <Skeleton className="h-9 w-80 max-w-full rounded-8" />
        <GallerySkeleton />
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-3 items-start">
          <div className="space-y-6 lg:col-span-2">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-16 w-full rounded-12" />
              ))}
            </div>
            <div className="border-t border-line pt-6 space-y-3">
              <Skeleton className="h-6 w-44 rounded-6" />
              <SkeletonText lines={3} />
            </div>
          </div>
          <TicketBoxSkeleton />
        </div>
      </div>
    </SkeletonGroup>
  );
}
