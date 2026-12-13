import { Card, Skeleton } from '../../ui/index.js';
import { TableSkeleton } from '../components/TableSkeleton.jsx';

function StatGridSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {[0, 1, 2, 3].map((i) => (
        <Card key={i} className="p-5 flex flex-col gap-2.5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-3 w-32" />
        </Card>
      ))}
    </div>
  );
}

function MiddleRowSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-6">
      <Card className="lg:col-span-3 p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3.5 w-56" />
          </div>
          <Skeleton className="h-9 w-32 rounded-[10px]" />
        </div>
        <Skeleton className="h-[220px] w-full rounded-[10px]" />
      </Card>
      <Card className="lg:col-span-2 p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-3.5 w-36" />
        <Skeleton className="h-2.5 w-full rounded-full" />
        <div className="grid grid-cols-3 gap-2 pt-1">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-[10px]" />
          ))}
        </div>
        <Skeleton className="h-11 w-full rounded-[10px] mt-auto" />
      </Card>
    </div>
  );
}

export function OverviewSkeleton() {
  return (
    <div role="status" aria-label="Loading overview…" className="flex flex-col">
      <StatGridSkeleton />
      <MiddleRowSkeleton />
      <TableSkeleton rows={5} label="" />
    </div>
  );
}
