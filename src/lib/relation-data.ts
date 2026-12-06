import "server-only";

import { and, asc, count, eq, ilike, isNull } from "drizzle-orm";
import { db } from "@/db";
import { author, genre, location, publisher } from "@/db/schema";
import { listQuerySchema, type ListSearchParams } from "@/dto/common";
import type { RelationType } from "@/dto/relation-create";
import { createPaginatedResult, getPageInRange, getPaginationOffset } from "@/lib/list-query";

function relationTable(type: RelationType) {
  switch (type) {
    case "author": return { table: author, label: author.name };
    case "genre": return { table: genre, label: genre.description };
    case "publisher": return { table: publisher, label: publisher.name };
    case "location": return { table: location, label: location.description };
  }
}

export async function getRelationList(type: RelationType, ownerUuid: string, searchParams: ListSearchParams) {
  const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
  const query = listQuerySchema.parse({ page: first(searchParams.page), pageSize: first(searchParams.pageSize), search: first(searchParams.search) });
  const { table, label } = relationTable(type);
  const where = and(type === "location" ? eq(table.ownerUuid, ownerUuid) : undefined, isNull(table.deletedAt), query.search ? ilike(label, `%${query.search}%`) : undefined);
  const total = (await db.select({ total: count() }).from(table).where(where))[0]?.total ?? 0;
  const page = getPageInRange(query.page, total, query.pageSize);
  const pageQuery = { ...query, page };
  const rows = await db.select({ id: table.uuid, label }).from(table).where(where).orderBy(asc(label), asc(table.uuid)).limit(query.pageSize).offset(getPaginationOffset(pageQuery));
  return { query: pageQuery, result: createPaginatedResult(rows, total, pageQuery) };
}

export async function getRelation(type: RelationType, ownerUuid: string, uuid: string) {
  const { table, label } = relationTable(type);
  return (await db.select({ id: table.uuid, label }).from(table).where(and(eq(table.uuid, uuid), type === "location" ? eq(table.ownerUuid, ownerUuid) : undefined, isNull(table.deletedAt))).limit(1))[0];
}
