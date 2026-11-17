import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import type { ListSearchParams } from "@/dto/common";
import { createListHref } from "@/lib/list-query";

type PaginationProps = {
  page: number;
  pathname: string;
  searchParams: ListSearchParams;
  totalPages: number;
};

export function Pagination({
  page,
  pathname,
  searchParams,
  totalPages,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const previousPage = Math.max(1, page - 1);
  const nextPage = Math.min(totalPages, page + 1);
  const canGoBack = page > 1;
  const canGoForward = page < totalPages;

  return (
    <nav aria-label="Paginação" className="flex items-center justify-between gap-3">
      {canGoBack ? (
        <Link
          aria-label="Página anterior"
          className="inline-flex min-h-11 items-center gap-2 rounded-md bg-secondary px-3 text-sm font-medium text-secondary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          href={createListHref(pathname, searchParams, previousPage)}
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
          Anterior
        </Link>
      ) : (
        <span />
      )}
      <p className="text-sm text-muted">
        Página {page} de {totalPages}
      </p>
      {canGoForward ? (
        <Link
          aria-label="Próxima página"
          className="inline-flex min-h-11 items-center gap-2 rounded-md bg-secondary px-3 text-sm font-medium text-secondary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          href={createListHref(pathname, searchParams, nextPage)}
        >
          Próxima
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
