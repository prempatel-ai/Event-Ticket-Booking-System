import { PageHeader } from '../../lib/topbarSlot.jsx';
import { Muted } from '../../ui/index.js';

/** Placeholder Activity page until connected to the backend. */
export function ActivityPage() {
  return (
    <div className="flex flex-col gap-3">
      <PageHeader title="Activity" />
      <Muted>The full activity log arrives when the panel is connected to the backend.</Muted>
    </div>
  );
}
