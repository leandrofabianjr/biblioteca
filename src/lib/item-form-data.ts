import "server-only";

import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { author, genre, item, itemAuthors, itemGenres, itemPlace, itemPublishers, place, publisher } from "@/db/schema";
import type { ItemFormInput } from "@/dto/item-form";
import { accessibleLibrary } from "@/lib/library-access";
import { getLibraries } from "@/lib/library-data";

export async function getItemFormData(ownerUuid: string, itemUuid?: string) {
  const [authors, genres, locations, publishers, libraries] = await Promise.all([
    db.select({ id: author.uuid, label: author.name }).from(author).where(and(eq(author.ownerUuid, ownerUuid), isNull(author.deletedAt))),
    db.select({ id: genre.uuid, label: genre.description }).from(genre).where(and(eq(genre.ownerUuid, ownerUuid), isNull(genre.deletedAt))),
    db.select({ id: place.uuid, label: place.description, libraryId: place.libraryUuid }).from(place)
      .where(and(accessibleLibrary(place.libraryUuid, ownerUuid), isNull(place.deletedAt))),
    db.select({ id: publisher.uuid, label: publisher.name }).from(publisher).where(and(eq(publisher.ownerUuid, ownerUuid), isNull(publisher.deletedAt))),
    getLibraries(ownerUuid),
  ]);
  const choices = libraries.map(({ id, name, ownerName, isOwner, isDefault }) => ({ id, label: `${name} — ${isOwner ? "Sua biblioteca" : ownerName}`, isOwner, isDefault }));
  const defaults: ItemFormInput = { libraryUuid: choices.find((entry) => entry.isOwner && entry.isDefault)?.id ?? "", authorIds: [], description: "", genreIds: [], locationUuid: "", publisherIds: [], year: String(new Date().getFullYear()), isbn: "", coverUrl: "", subtitle: "", synopsis: "", language: "", pageCount: "", googleBooksVolumeId: "", newRelations: [] };
  if (!itemUuid) return { authors, defaults, genres, locations, publishers, libraries: choices };
  const existing = (await db.select().from(item).where(and(eq(item.uuid, itemUuid), eq(item.ownerUuid, ownerUuid), accessibleLibrary(item.libraryUuid, ownerUuid), isNull(item.deletedAt))).limit(1))[0];
  if (!existing) return null;
  const [itemAuthorsRows, itemGenresRows, itemPublishersRows, currentPlaces] = await Promise.all([
    db.select({ id: itemAuthors.authorUuid }).from(itemAuthors).innerJoin(author, eq(itemAuthors.authorUuid, author.uuid)).where(and(eq(itemAuthors.itemUuid, itemUuid), eq(author.ownerUuid, ownerUuid), isNull(author.deletedAt))),
    db.select({ id: itemGenres.genreUuid }).from(itemGenres).innerJoin(genre, eq(itemGenres.genreUuid, genre.uuid)).where(and(eq(itemGenres.itemUuid, itemUuid), eq(genre.ownerUuid, ownerUuid), isNull(genre.deletedAt))),
    db.select({ id: itemPublishers.publisherUuid }).from(itemPublishers).innerJoin(publisher, eq(itemPublishers.publisherUuid, publisher.uuid)).where(and(eq(itemPublishers.itemUuid, itemUuid), eq(publisher.ownerUuid, ownerUuid), isNull(publisher.deletedAt))),
    db.select({ id: itemPlace.placeUuid }).from(itemPlace).where(and(eq(itemPlace.itemUuid, itemUuid), isNull(itemPlace.endedAt))),
  ]);
  const currentId = currentPlaces[0]?.id;
  const available = currentId ? locations.some((entry) => entry.id === currentId && entry.libraryId === existing.libraryUuid) : false;
  const hasUnavailableLocation = currentId ? !available : existing.locationUuid !== null;
  return { authors, genres, locations, publishers, libraries: choices, hasUnavailableLocation, defaults: { libraryUuid: existing.libraryUuid, authorIds: itemAuthorsRows.map((row) => row.id), description: existing.description, genreIds: itemGenresRows.map((row) => row.id), locationUuid: available ? currentId! : "", publisherIds: itemPublishersRows.map((row) => row.id), year: String(existing.year), isbn: existing.isbn ?? "", coverUrl: existing.coverUrl ?? "", subtitle: existing.subtitle ?? "", synopsis: existing.synopsis ?? "", language: existing.language ?? "", pageCount: existing.pageCount === null ? "" : String(existing.pageCount), googleBooksVolumeId: existing.googleBooksVolumeId ?? "", newRelations: [] } };
}
