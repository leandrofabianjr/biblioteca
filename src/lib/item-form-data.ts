import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { author, genre, item, itemAuthors, itemGenres, itemPublishers, location, publisher } from "@/db/schema";
import type { ItemFormInput } from "@/dto/item-form";

export async function getItemFormData(ownerUuid: string, itemUuid?: string) {
  const [authors, genres, locations, publishers] = await Promise.all([
    db.select({ id: author.uuid, label: author.name }).from(author).where(and(eq(author.ownerUuid, ownerUuid), isNull(author.deletedAt))),
    db.select({ id: genre.uuid, label: genre.description }).from(genre).where(and(eq(genre.ownerUuid, ownerUuid), isNull(genre.deletedAt))),
    db.select({ id: location.uuid, label: location.description }).from(location).where(and(eq(location.ownerUuid, ownerUuid), isNull(location.deletedAt))),
    db.select({ id: publisher.uuid, label: publisher.name }).from(publisher).where(and(eq(publisher.ownerUuid, ownerUuid), isNull(publisher.deletedAt))),
  ]);
  const defaults: ItemFormInput = { authorIds: [], description: "", genreIds: [], locationUuid: "", publisherIds: [], year: String(new Date().getFullYear()) };
  if (!itemUuid) return { authors, defaults, genres, locations, publishers };
  const existing = (await db.select().from(item).where(and(eq(item.uuid, itemUuid), eq(item.ownerUuid, ownerUuid), isNull(item.deletedAt))).limit(1))[0];
  if (!existing) return null;
  const [itemAuthorsRows, itemGenresRows, itemPublishersRows] = await Promise.all([
    db.select({ id: itemAuthors.authorUuid }).from(itemAuthors).where(eq(itemAuthors.itemUuid, itemUuid)),
    db.select({ id: itemGenres.genreUuid }).from(itemGenres).where(eq(itemGenres.itemUuid, itemUuid)),
    db.select({ id: itemPublishers.publisherUuid }).from(itemPublishers).where(eq(itemPublishers.itemUuid, itemUuid)),
  ]);
  return { authors, defaults: { authorIds: itemAuthorsRows.map((row) => row.id), description: existing.description, genreIds: itemGenresRows.map((row) => row.id), locationUuid: existing.locationUuid ?? "", publisherIds: itemPublishersRows.map((row) => row.id), year: String(existing.year) }, genres, locations, publishers };
}
