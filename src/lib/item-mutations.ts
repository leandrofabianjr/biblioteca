"use server";

import "server-only";

import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { author, genre, item, itemAuthors, itemGenres, itemPublishers, location, publisher } from "@/db/schema";
import { itemPayloadSchema, type ItemFormValues } from "@/dto/item-form";
import { getSession } from "@/lib/session";

async function assertRelations(ownerUuid: string, values: ItemFormValues) {
  const [authors, genres, publishers, locations] = await Promise.all([
    values.authorIds.length ? db.select({ uuid: author.uuid }).from(author).where(and(inArray(author.uuid, values.authorIds), eq(author.ownerUuid, ownerUuid), isNull(author.deletedAt))) : [],
    values.genreIds.length ? db.select({ uuid: genre.uuid }).from(genre).where(and(inArray(genre.uuid, values.genreIds), eq(genre.ownerUuid, ownerUuid), isNull(genre.deletedAt))) : [],
    values.publisherIds.length ? db.select({ uuid: publisher.uuid }).from(publisher).where(and(inArray(publisher.uuid, values.publisherIds), eq(publisher.ownerUuid, ownerUuid), isNull(publisher.deletedAt))) : [],
    values.locationUuid ? db.select({ uuid: location.uuid }).from(location).where(and(eq(location.uuid, values.locationUuid), eq(location.ownerUuid, ownerUuid), isNull(location.deletedAt))) : [],
  ]);
  if (authors.length !== values.authorIds.length || genres.length !== values.genreIds.length || publishers.length !== values.publisherIds.length || (values.locationUuid && locations.length !== 1)) throw new Error("Uma das relações selecionadas não está disponível.");
}

export async function saveItem(input: ItemFormValues, itemUuid?: string) {
  const session = await getSession();
  if (!session) throw new Error("Não autorizado.");
  const values = itemPayloadSchema.parse(input);
  const ownerUuid = session.user.id;
  await assertRelations(ownerUuid, values);
  const target = itemUuid
    ? (await db.select({ uuid: item.uuid }).from(item).where(and(eq(item.uuid, itemUuid), eq(item.ownerUuid, ownerUuid), isNull(item.deletedAt))).limit(1))[0]?.uuid
    : crypto.randomUUID();
  if (!target) throw new Error("Item não encontrado.");
  const queries = [
    itemUuid ? db.update(item).set({ description: values.description, year: values.year, locationUuid: values.locationUuid, updatedAt: new Date().toISOString() }).where(and(eq(item.uuid, target), eq(item.ownerUuid, ownerUuid))) : db.insert(item).values({ uuid: target, ownerUuid, description: values.description, year: values.year, locationUuid: values.locationUuid }),
    db.delete(itemAuthors).where(eq(itemAuthors.itemUuid, target)), db.delete(itemGenres).where(eq(itemGenres.itemUuid, target)), db.delete(itemPublishers).where(eq(itemPublishers.itemUuid, target)),
    ...values.authorIds.map((authorUuid) => db.insert(itemAuthors).values({ itemUuid: target, authorUuid })),
    ...values.genreIds.map((genreUuid) => db.insert(itemGenres).values({ itemUuid: target, genreUuid })),
    ...values.publisherIds.map((publisherUuid) => db.insert(itemPublishers).values({ itemUuid: target, publisherUuid })),
  ];
  await db.batch(queries as [typeof queries[number], ...typeof queries[number][]]);
  revalidatePath("/itens");
  return { uuid: target };
}
