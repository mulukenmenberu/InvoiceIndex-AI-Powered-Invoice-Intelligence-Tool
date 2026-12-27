import { useMemo, useState } from 'react';

export function usePagination<T>(items: T[], defaultPageSize = 5) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeRaw] = useState(defaultPageSize);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const paged = useMemo(
    () => items.slice((safePage - 1) * pageSize, safePage * pageSize),
    [items, safePage, pageSize]
  );

  function setPageSize(n: number) {
    setPageSizeRaw(n);
    setPage(1);
  }

  return { paged, page: safePage, setPage, pageSize, setPageSize, totalPages, totalItems: items.length };
}
