import "server-only";

import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { author, genre, item, itemAuthors, itemGenres, itemPlace, itemPublishers, place, publisher } from "@/db/schema";
import type { ItemDetail } from "@/dto/item-detail";
import { accessibleLibrary } from "@/lib/library-access";

export async function getItemDetail(ownerUuid: string, itemUuid: string): Promise<ItemDetail | null> {
  const [record] = await db.select({ uuid: item.uuid, ownerUuid: item.ownerUuid, description: item.description, year: item.year, location: place.description, isbn: item.isbn, coverUrl: item.coverUrl, subtitle: item.subtitle, synopsis: item.synopsis, language: item.language, pageCount: item.pageCount, googleBooksVolumeId: item.googleBooksVolumeId })
    .from(item)
    .leftJoin(itemPlace, and(eq(itemPlace.itemUuid, item.uuid), isNull(itemPlace.endedAt)))
    .leftJoin(place, and(eq(itemPlace.placeUuid, place.uuid), eq(place.libraryUuid, item.libraryUuid), isNull(place.deletedAt)))
    .where(and(eq(item.uuid, itemUuid), accessibleLibrary(item.libraryUuid, ownerUuid), isNull(item.deletedAt)))
    .limit(1);
  if (!record) return null;

  const [authors, genres, publishers] = await Promise.all([
    db.select({ label: author.name }).from(itemAuthors).innerJoin(item, eq(itemAuthors.itemUuid, item.uuid)).innerJoin(author, eq(itemAuthors.authorUuid, author.uuid))
      .where(and(eq(itemAuthors.itemUuid, itemUuid), accessibleLibrary(item.libraryUuid, ownerUuid), isNull(item.deletedAt), eq(author.ownerUuid, item.ownerUuid), isNull(author.deletedAt))).orderBy(asc(author.name)),
    db.select({ label: genre.description }).from(itemGenres).innerJoin(item, eq(itemGenres.itemUuid, item.uuid)).innerJoin(genre, eq(itemGenres.genreUuid, genre.uuid))
      .where(and(eq(itemGenres.itemUuid, itemUuid), accessibleLibrary(item.libraryUuid, ownerUuid), isNull(item.deletedAt), eq(genre.ownerUuid, item.ownerUuid), isNull(genre.deletedAt))).orderBy(asc(genre.description)),
    db.select({ label: publisher.name }).from(itemPublishers).innerJoin(item, eq(itemPublishers.itemUuid, item.uuid)).innerJoin(publisher, eq(itemPublishers.publisherUuid, publisher.uuid))
      .where(and(eq(itemPublishers.itemUuid, itemUuid), accessibleLibrary(item.libraryUuid, ownerUuid), isNull(item.deletedAt), eq(publisher.ownerUuid, item.ownerUuid), isNull(publisher.deletedAt))).orderBy(asc(publisher.name)),
  ]);
  const { ownerUuid: creator, ...details } = record;
  return { ...details, canEdit: creator === ownerUuid, authors: authors.map((row) => row.label), genres: genres.map((row) => row.label), publishers: publishers.map((row) => row.label) };
}
