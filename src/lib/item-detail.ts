import "server-only";

import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { author, genre, item, itemAuthors, itemGenres, itemPublishers, location, publisher } from "@/db/schema";
import type { ItemDetail } from "@/dto/item-detail";

export async function getItemDetail(ownerUuid: string, itemUuid: string): Promise<ItemDetail | null> {
  const [record] = await db.select({ description: item.description, year: item.year, location: location.description, isbn: item.isbn, coverUrl: item.coverUrl, subtitle: item.subtitle, synopsis: item.synopsis, language: item.language, pageCount: item.pageCount, googleBooksVolumeId: item.googleBooksVolumeId })
    .from(item)
    .leftJoin(location, and(eq(item.locationUuid, location.uuid), eq(location.ownerUuid, ownerUuid), isNull(location.deletedAt)))
    .where(and(eq(item.uuid, itemUuid), eq(item.ownerUuid, ownerUuid), isNull(item.deletedAt)))
    .limit(1);
  if (!record) return null;

  const [authors, genres, publishers] = await Promise.all([
    db.select({ label: author.name }).from(itemAuthors).innerJoin(author, eq(itemAuthors.authorUuid, author.uuid))
      .where(and(eq(itemAuthors.itemUuid, itemUuid), eq(author.ownerUuid, ownerUuid), isNull(author.deletedAt))).orderBy(asc(author.name)),
    db.select({ label: genre.description }).from(itemGenres).innerJoin(genre, eq(itemGenres.genreUuid, genre.uuid))
      .where(and(eq(itemGenres.itemUuid, itemUuid), eq(genre.ownerUuid, ownerUuid), isNull(genre.deletedAt))).orderBy(asc(genre.description)),
    db.select({ label: publisher.name }).from(itemPublishers).innerJoin(publisher, eq(itemPublishers.publisherUuid, publisher.uuid))
      .where(and(eq(itemPublishers.itemUuid, itemUuid), eq(publisher.ownerUuid, ownerUuid), isNull(publisher.deletedAt))).orderBy(asc(publisher.name)),
  ]);
  return { ...record, authors: authors.map((row) => row.label), genres: genres.map((row) => row.label), publishers: publishers.map((row) => row.label) };
}
