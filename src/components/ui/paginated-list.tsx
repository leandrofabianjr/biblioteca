import type { ReactNode } from "react";

import type { ListSearchParams } from "@/dto/common";
import type { PaginatedResult } from "@/lib/list-query";

import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";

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
      <Pagination
        page={pagination.page}
        pathname={pathname}
        searchParams={searchParams}
        totalPages={pagination.totalPages}
      />
    </div>
  );
}
