import type { ReactNode } from "react";
import { cn } from "cn";

import type { ListSearchParams } from "@/dto/common";
import type { PaginatedResult } from "@/lib/list-query";

import { EmptyState } from "@/components/ui/empty-state";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { createListHref } from "@/lib/list-query";

type PaginatedListProps<T> = {
  emptyDescription: string;
  emptyTitle: string;
  getItemKey: (item: T) => string;
  itemsClassName?: string;
  pagination: PaginatedResult<T>;
  pathname: string;
  renderItem: (item: T) => ReactNode;
  searchParams: ListSearchParams;
};

export function PaginatedList<T>({
  emptyDescription,
  emptyTitle,
  getItemKey,
  itemsClassName,
  pagination,
  pathname,
  renderItem,
  searchParams,
}: PaginatedListProps<T>) {
  if (pagination.items.length === 0) {
    return <EmptyState description={emptyDescription} title={emptyTitle} />;
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground" role="status">{pagination.total.toLocaleString("pt-BR")} {pagination.total === 1 ? "resultado" : "resultados"}</p>
      <div className={cn(itemsClassName)}>
        {pagination.items.map((item) => (
          <div key={getItemKey(item)}>{renderItem(item)}</div>
        ))}
      </div>
      {pagination.totalPages > 1 ? (
        <Pagination>
          <PaginationContent>
            {pagination.page > 1 ? (
              <PaginationItem>
                <PaginationPrevious
                  href={createListHref(pathname, searchParams, pagination.page - 1)}
                  text="Anterior"
                />
              </PaginationItem>
            ) : null}
            {getPaginationTokens(pagination.page, pagination.totalPages).map((token, index) =>
              token === "ellipsis" ? (
                <PaginationItem key={`${token}-${index}`}>
                  <PaginationEllipsis />
                </PaginationItem>
              ) : (
                <PaginationItem key={token}>
                  <PaginationLink
                    href={createListHref(pathname, searchParams, token)}
                    isActive={token === pagination.page}
                  >
                    {token}
                  </PaginationLink>
                </PaginationItem>
              ),
            )}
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

function getPaginationTokens(page: number, totalPages: number): Array<number | "ellipsis"> {
  const pages = new Set([1, page - 1, page, page + 1, totalPages]);
  const visiblePages = [...pages]
    .filter((value) => value >= 1 && value <= totalPages)
    .sort((first, second) => first - second);

  return visiblePages.flatMap((value, index) => {
    const previous = visiblePages[index - 1];

    return previous !== undefined && value - previous > 1 ? ["ellipsis", value] : [value];
  });
}
