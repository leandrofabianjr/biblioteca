import type { ListQuery, ListSearchParams } from "@/dto/common";
import { listQuerySchema } from "@/dto/common";

export type PaginatedResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseListQuery(searchParams: ListSearchParams): ListQuery {
  return listQuerySchema.parse({
    page: firstValue(searchParams.page),
    pageSize: firstValue(searchParams.pageSize),
    search: firstValue(searchParams.search),
  });
}

export function getPaginationOffset({ page, pageSize }: ListQuery): number {
  return (page - 1) * pageSize;
}

export function getTotalPages(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

export function getPageInRange(
  page: number,
  total: number,
  pageSize: number,
): number {
  return Math.min(Math.max(1, page), getTotalPages(total, pageSize));
}

export function createPaginatedResult<T>(
  items: T[],
  total: number,
  query: ListQuery,
): PaginatedResult<T> {
  return {
    items,
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: getTotalPages(total, query.pageSize),
  };
}

export function createListHref(
  pathname: string,
  searchParams: ListSearchParams,
  page: number,
): string {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(searchParams)) {
    if (key === "page" || value === undefined) {
      continue;
    }

    for (const item of Array.isArray(value) ? value : [value]) {
      query.append(key, item);
    }
  }

  query.set("page", page.toString());

  return `${pathname}?${query.toString()}`;
}
