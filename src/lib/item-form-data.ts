import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { author, genre, item, itemAuthors, itemGenres, itemPublishers, location, publisher } from "@/db/schema";
import type { ItemFormInput } from "@/dto/item-form";
import { accessibleLibrary } from "@/lib/library-access";

export async function getItemFormData(ownerUuid: string, itemUuid?: string) {
  const [authors, genres, locations, publishers] = await Promise.all([
    db.select({ id: author.uuid, label: author.name }).from(author).where(and(eq(author.ownerUuid, ownerUuid), isNull(author.deletedAt))),
    db.select({ id: genre.uuid, label: genre.description }).from(genre).where(and(eq(genre.ownerUuid, ownerUuid), isNull(genre.deletedAt))),
    db.select({ id: location.uuid, label: location.description }).from(location).where(and(eq(location.ownerUuid, ownerUuid), isNull(location.deletedAt))),
    db.select({ id: publisher.uuid, label: publisher.name }).from(publisher).where(and(eq(publisher.ownerUuid, ownerUuid), isNull(publisher.deletedAt))),
  ]);
  const defaults: ItemFormInput = { authorIds: [], description: "", genreIds: [], locationUuid: "", publisherIds: [], year: String(new Date().getFullYear()), isbn: "", coverUrl: "", subtitle: "", synopsis: "", language: "", pageCount: "", googleBooksVolumeId: "", newRelations: [] };
  if (!itemUuid) return { authors, defaults, genres, locations, publishers };
  const existing = (await db.select().from(item).where(and(eq(item.uuid, itemUuid), eq(item.ownerUuid, ownerUuid), accessibleLibrary(item.libraryUuid, ownerUuid), isNull(item.deletedAt))).limit(1))[0];
  if (!existing) return null;
  const [itemAuthorsRows, itemGenresRows, itemPublishersRows] = await Promise.all([
    db.select({ id: itemAuthors.authorUuid }).from(itemAuthors).innerJoin(author, eq(itemAuthors.authorUuid, author.uuid)).where(and(eq(itemAuthors.itemUuid, itemUuid), eq(author.ownerUuid, ownerUuid), isNull(author.deletedAt))),
    db.select({ id: itemGenres.genreUuid }).from(itemGenres).innerJoin(genre, eq(itemGenres.genreUuid, genre.uuid)).where(and(eq(itemGenres.itemUuid, itemUuid), eq(genre.ownerUuid, ownerUuid), isNull(genre.deletedAt))),
    db.select({ id: itemPublishers.publisherUuid }).from(itemPublishers).innerJoin(publisher, eq(itemPublishers.publisherUuid, publisher.uuid)).where(and(eq(itemPublishers.itemUuid, itemUuid), eq(publisher.ownerUuid, ownerUuid), isNull(publisher.deletedAt))),
  ]);
  const hasUnavailableLocation = existing.locationUuid !== null && !locations.some((option) => option.id === existing.locationUuid);
  return { authors, defaults: { authorIds: itemAuthorsRows.map((row) => row.id), description: existing.description, genreIds: itemGenresRows.map((row) => row.id), locationUuid: hasUnavailableLocation ? "" : existing.locationUuid ?? "", publisherIds: itemPublishersRows.map((row) => row.id), year: String(existing.year), isbn: existing.isbn ?? "", coverUrl: existing.coverUrl ?? "", subtitle: existing.subtitle ?? "", synopsis: existing.synopsis ?? "", language: existing.language ?? "", pageCount: existing.pageCount === null ? "" : String(existing.pageCount), googleBooksVolumeId: existing.googleBooksVolumeId ?? "", newRelations: [] }, genres, hasUnavailableLocation, locations, publishers };
}
