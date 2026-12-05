import "server-only";

import { and, count, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { author, genre, item, location, publisher } from "@/db/schema";
import type { DashboardTotals } from "@/dto/dashboard";
import { accessibleLibrary } from "@/lib/library-access";

export async function getDashboardTotals(ownerUuid: string): Promise<DashboardTotals> {
  const [items, authors, genres, publishers, locations] = await db.batch([
    db.select({ total: count() }).from(item).where(and(accessibleLibrary(item.libraryUuid, ownerUuid), isNull(item.deletedAt))),
    db.select({ total: count() }).from(author).where(and(eq(author.ownerUuid, ownerUuid), isNull(author.deletedAt))),
    db.select({ total: count() }).from(genre).where(and(eq(genre.ownerUuid, ownerUuid), isNull(genre.deletedAt))),
    db.select({ total: count() }).from(publisher).where(and(eq(publisher.ownerUuid, ownerUuid), isNull(publisher.deletedAt))),
    db.select({ total: count() }).from(location).where(and(eq(location.ownerUuid, ownerUuid), isNull(location.deletedAt))),
  ]);
  return { items: items[0].total, authors: authors[0].total, genres: genres[0].total, publishers: publishers[0].total, locations: locations[0].total };
}
