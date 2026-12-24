"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { formatNumber } from "@jajanin/domain";
import { cx } from "@/components/ui";

/** Five rows per page everywhere, so panels side by side stay the same height. */
export const PAGE_SIZE = 5;

export function usePaged<T>(items: readonly T[], size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const [page, setPage] = useState(0);
  // Keep the page valid when the list shrinks (an approval removes a row).
  useEffect(() => {
    if (page > pages - 1) setPage(pages - 1);
  }, [page, pages]);
  const current = Math.min(page, pages - 1);
  return {
    rows: items.slice(current * size, current * size + size),
    page: current,
    pages,
    total: items.length,
    size,
    setPage,
  };
}

/** Footer of a paged list: "6–7 dari 7" and two square buttons. Hidden when one page is enough. */
export function Pager({ paged, label, className }: { paged: ReturnType<typeof usePaged<unknown>>; label: string; className?: string }) {
  const { page, pages, total, size, setPage } = paged;
  if (pages <= 1) return null;
  const from = page * size + 1;
  const to = Math.min(total, from + size - 1);
  return (
    <nav aria-label={`Halaman ${label}`} className={cx("flex items-center justify-between gap-3 border-t border-ink/15 px-5 py-2.5 max-md:px-4 max-md:py-3.5", className)}>
      <p className="tabular text-[13px] text-muted max-md:text-[14px]">
        {from} sampai {to} dari {formatNumber(total)}
      </p>
      <div className="flex items-center gap-1.5 max-md:gap-2.5">
        <button
          type="button"
          aria-label="Halaman sebelumnya"
          disabled={page === 0}
          onClick={() => setPage(page - 1)}
          className="btn size-11 bg-sheet disabled:opacity-35 md:size-8"
        >
          <ChevronLeft size={16} aria-hidden />
        </button>
        <span className="tabular w-12 text-center font-mono text-[12px] max-md:text-[14px]">
          {page + 1}/{pages}
        </span>
        <button
          type="button"
          aria-label="Halaman berikutnya"
          disabled={page >= pages - 1}
          onClick={() => setPage(page + 1)}
          className="btn size-11 bg-sheet disabled:opacity-35 md:size-8"
        >
          <ChevronRight size={16} aria-hidden />
        </button>
      </div>
    </nav>
  );
}
