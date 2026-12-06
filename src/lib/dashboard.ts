import "server-only";

import { and, count, isNull } from "drizzle-orm";
import { db } from "@/db";
import { author, genre, item, place, publisher } from "@/db/schema";
import type { DashboardTotals } from "@/dto/dashboard";
import { accessibleLibrary } from "@/lib/library-access";

export async function getDashboardTotals(ownerUuid: string): Promise<DashboardTotals> {
  const [items, authors, genres, publishers, locations] = await db.batch([
    db.select({ total: count() }).from(item).where(and(accessibleLibrary(item.libraryUuid, ownerUuid), isNull(item.deletedAt))),
    db.select({ total: count() }).from(author).where(isNull(author.deletedAt)),
    db.select({ total: count() }).from(genre).where(isNull(genre.deletedAt)),
    db.select({ total: count() }).from(publisher).where(isNull(publisher.deletedAt)),
    db.select({ total: count() }).from(place).where(and(accessibleLibrary(place.libraryUuid, ownerUuid), isNull(place.deletedAt))),
  ]);
  return { items: items[0].total, authors: authors[0].total, genres: genres[0].total, publishers: publishers[0].total, locations: locations[0].total };
}
