import "server-only";

import { and, count, countDistinct, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { author, genre, item, itemAuthors, itemGenres, itemPublishers, place, publisher } from "@/db/schema";
import type { DashboardTotals } from "@/dto/dashboard";
import { accessibleLibrary } from "@/lib/library-access";

export async function getDashboardTotals(ownerUuid: string): Promise<DashboardTotals> {
  const [items, authors, genres, publishers, locations] = await db.batch([
    db.select({ total: count() }).from(item).where(and(accessibleLibrary(item.libraryUuid, ownerUuid), isNull(item.deletedAt))),
    db.select({ total: countDistinct(author.uuid) }).from(author)
      .innerJoin(itemAuthors, eq(itemAuthors.authorUuid, author.uuid)).innerJoin(item, eq(item.uuid, itemAuthors.itemUuid))
      .where(and(accessibleLibrary(item.libraryUuid, ownerUuid), isNull(item.deletedAt), isNull(author.deletedAt))),
    db.select({ total: countDistinct(genre.uuid) }).from(genre)
      .innerJoin(itemGenres, eq(itemGenres.genreUuid, genre.uuid)).innerJoin(item, eq(item.uuid, itemGenres.itemUuid))
      .where(and(accessibleLibrary(item.libraryUuid, ownerUuid), isNull(item.deletedAt), isNull(genre.deletedAt))),
    db.select({ total: countDistinct(publisher.uuid) }).from(publisher)
      .innerJoin(itemPublishers, eq(itemPublishers.publisherUuid, publisher.uuid)).innerJoin(item, eq(item.uuid, itemPublishers.itemUuid))
      .where(and(accessibleLibrary(item.libraryUuid, ownerUuid), isNull(item.deletedAt), isNull(publisher.deletedAt))),
    db.select({ total: count() }).from(place).where(and(accessibleLibrary(place.libraryUuid, ownerUuid), isNull(place.deletedAt))),
  ]);
  return { items: items[0].total, authors: authors[0].total, genres: genres[0].total, publishers: publishers[0].total, locations: locations[0].total };
}
