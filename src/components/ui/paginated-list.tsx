import type { ReactNode } from "react";

import type { ListSearchParams } from "@/dto/common";
import type { PaginatedResult } from "@/lib/list-query";

import { EmptyState } from "@/components/ui/empty-state";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { createListHref } from "@/lib/list-query";

type PaginatedListProps<T> = {
  emptyDescription: string;
  emptyTitle: string;
  getItemKey: (item: T) => string;
  pagination: PaginatedResult<T>;
  pathname: string;
  renderItem: (item: T) => ReactNode;
  searchParams: ListSearchParams;
};

export function PaginatedList<T>({
  emptyDescription,
  emptyTitle,
  getItemKey,
  pagination,
  pathname,
  renderItem,
  searchParams,
}: PaginatedListProps<T>) {
  if (pagination.items.length === 0) {
    return <EmptyState description={emptyDescription} title={emptyTitle} />;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        {pagination.items.map((item) => (
          <div key={getItemKey(item)}>{renderItem(item)}</div>
        ))}
      </div>
      {pagination.totalPages > 1 ? (
        <Pagination className="justify-between">
          <PaginationContent>
            {pagination.page > 1 ? (
              <PaginationItem>
                <PaginationPrevious
                  href={createListHref(pathname, searchParams, pagination.page - 1)}
                  text="Anterior"
                />
              </PaginationItem>
            ) : null}
          </PaginationContent>
          <p className="text-xs/relaxed text-muted-foreground">
            Página {pagination.page} de {pagination.totalPages}
          </p>
          <PaginationContent>
            {pagination.page < pagination.totalPages ? (
              <PaginationItem>
                <PaginationNext
                  href={createListHref(pathname, searchParams, pagination.page + 1)}
                  text="Próxima"
                />
              </PaginationItem>
            ) : null}
          </PaginationContent>
        </Pagination>
      ) : null}
    </div>
  );
}
