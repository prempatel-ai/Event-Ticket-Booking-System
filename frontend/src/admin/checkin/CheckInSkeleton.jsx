import { Card, Skeleton } from '../../ui/index.js';

function ScannerCardSkeleton() {
  return (
    <Card className="p-6 flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <Skeleton className="h-9 w-56 rounded-[10px]" />
        <Skeleton className="h-9 w-40 rounded-[10px]" />
      </div>
      <Skeleton className="h-[240px] w-full rounded-[12px]" />
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-4 w-36" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-28 rounded-[10px]" />
          <Skeleton className="h-9 w-28 rounded-[10px]" />
        </div>
      </div>
    </Card>
  );
}

function RecentScansSkeleton() {
  return (
    <Card className="p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-8 w-44 rounded-[10px]" />
      </div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center justify-between py-2 border-t border-line first:border-t-0">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </Card>
  );
}

function StatsColumnSkeleton() {
  return (
    <Card className="p-6 flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
      <Skeleton className="h-12 w-28" />
      <Skeleton className="h-2.5 w-full rounded-full" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-16 w-full rounded-[10px]" />
        <Skeleton className="h-16 w-full rounded-[10px]" />
      </div>
      <div className="flex flex-col gap-2.5 pt-2 border-t border-line">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-8 w-full rounded-[8px]" />
        ))}
      </div>
    </Card>
  );
}

export function CheckInSkeleton() {
  return (
    <div role="status" aria-label="Loading gate check-in…" className="flex flex-col gap-6">
      <div className="flex justify-between items-center gap-4 flex-wrap">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-10 w-72 rounded-[10px]" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <ScannerCardSkeleton />
          <RecentScansSkeleton />
        </div>
        <StatsColumnSkeleton />
      </div>
    </div>
  );
}
