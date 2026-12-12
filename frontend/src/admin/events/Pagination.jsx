import { formatRange } from '../../lib/format.js';
import { Button, Muted } from '../../ui/index.js';

function DesktopPager({ page, totalPages, start, end, total, onPageChange }) {
  return (
    <div className="flex justify-between items-center mt-4 pt-4 border-0 border-t border-solid border-line-soft">
      <Muted>{formatRange(start, end, total)}</Muted>
      <div className="flex gap-2">
        <Button
          variant="ghost"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

/** Desktop Previous/Next pagination or mobile "Load more" footer. */
export function Pagination({
  isDesktop,
  page,
  pageSize,
  total,
  visibleCount,
  onPageChange,
  onLoadMore,
}) {
  if (total === 0) return null;
  if (!isDesktop) {
    return visibleCount < total ? (
      <Button variant="ghost" fullWidth onClick={onLoadMore}>
        Load more
      </Button>
    ) : null;
  }
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);
  return (
    <DesktopPager
      page={page}
      totalPages={Math.max(1, Math.ceil(total / pageSize))}
      start={start}
      end={end}
      total={total}
      onPageChange={onPageChange}
    />
  );
}
