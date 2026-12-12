import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/** Read and update EventsPanel filter/pagination/edit state in URL query parameters. */
export function useEventQueryParams() {
  const [params, setParams] = useSearchParams();
  const update = useCallback(
    (patch) => {
      setParams((prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) {
          if (!v || (k === 'sort' && v === 'date_asc') || (k === 'page' && Number(v) === 1)) {
            next.delete(k);
          } else {
            next.set(k, String(v));
          }
        }
        return next;
      });
    },
    [setParams]
  );
  return {
    status: params.get('status') || '',
    q: params.get('q') || '',
    category: params.get('category') || '',
    sort: params.get('sort') || 'date_asc',
    page: Math.max(1, Number(params.get('page') || 1)),
    editId: params.get('edit') || '',
    update,
  };
}
