"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { and, eq, isNull, notExists } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { withDatabaseTransaction } from "@/db/transaction";
import { author, genre, item, itemAuthors, itemGenres, itemPublishers, location, publisher } from "@/db/schema";
import { relationCreateSchema, relationTypeSchema } from "@/dto/relation-create";
import { getSession } from "@/lib/session";

export async function createRelation(type: unknown, input: unknown) {
  const session = await getSession();
  if (!session) throw new Error("Não autorizado.");
  const relationType = relationTypeSchema.parse(type);
  const { label } = relationCreateSchema.parse(input);
  const ownerUuid = session.user.id;
  const rows = relationType === "author"
    ? await db.insert(author).values({ ownerUuid, name: label }).returning({ id: author.uuid, label: author.name })
    : relationType === "genre"
      ? await db.insert(genre).values({ ownerUuid, description: label }).returning({ id: genre.uuid, label: genre.description })
      : relationType === "publisher"
        ? await db.insert(publisher).values({ ownerUuid, name: label }).returning({ id: publisher.uuid, label: publisher.name })
        : await db.insert(location).values({ ownerUuid, description: label }).returning({ id: location.uuid, label: location.description });
  for (const path of ["/itens", "/autores", "/generos", "/editoras", "/localizacoes"]) revalidatePath(path);
  return rows[0];
}

export async function updateRelation(type: unknown, uuid: unknown, input: unknown) {
  const session = await getSession();
  if (!session) throw new Error("Não autorizado.");
  const relationType = relationTypeSchema.parse(type);
  const id = z.uuid().parse(uuid);
  const { label } = relationCreateSchema.parse(input);
  const ownerUuid = session.user.id;
  const updatedAt = new Date().toISOString();
  const rows = relationType === "author"
    ? await db.update(author).set({ name: label, updatedAt }).where(and(eq(author.uuid, id), eq(author.ownerUuid, ownerUuid), isNull(author.deletedAt))).returning({ id: author.uuid })
    : relationType === "genre"
      ? await db.update(genre).set({ description: label, updatedAt }).where(and(eq(genre.uuid, id), eq(genre.ownerUuid, ownerUuid), isNull(genre.deletedAt))).returning({ id: genre.uuid })
      : relationType === "publisher"
        ? await db.update(publisher).set({ name: label, updatedAt }).where(and(eq(publisher.uuid, id), eq(publisher.ownerUuid, ownerUuid), isNull(publisher.deletedAt))).returning({ id: publisher.uuid })
        : await db.update(location).set({ description: label, updatedAt }).where(and(eq(location.uuid, id), eq(location.ownerUuid, ownerUuid), isNull(location.deletedAt))).returning({ id: location.uuid });
  if (!rows.length) throw new Error("Registro não encontrado.");
  for (const path of ["/itens", "/autores", "/generos", "/editoras", "/localizacoes"]) revalidatePath(path);
}

export async function removeRelation(type: unknown, uuid: unknown) {
  const session = await getSession();
  if (!session) throw new Error("Não autorizado.");
  const relationType = relationTypeSchema.parse(type);
  const id = z.uuid().parse(uuid);
  const ownerUuid = session.user.id;
  const rows = await withDatabaseTransaction(async (tx) => {
    const table = relationType === "author" ? author : relationType === "genre" ? genre : relationType === "publisher" ? publisher : location;
    const [locked] = await tx.select({ uuid: table.uuid }).from(table)
      .where(and(eq(table.uuid, id), eq(table.ownerUuid, ownerUuid), isNull(table.deletedAt))).for("update");
    if (!locked) return [];
    // A verificação usa um novo snapshot depois de obter o bloqueio do registro.
    const now = new Date().toISOString();
    return relationType === "author"
      ? tx.update(author).set({ deletedAt: now, updatedAt: now }).where(and(eq(author.uuid, id), eq(author.ownerUuid, ownerUuid), isNull(author.deletedAt), notExists(tx.select({ id: itemAuthors.itemUuid }).from(itemAuthors).where(eq(itemAuthors.authorUuid, author.uuid))))).returning({ id: author.uuid })
      : relationType === "genre"
        ? tx.update(genre).set({ deletedAt: now, updatedAt: now }).where(and(eq(genre.uuid, id), eq(genre.ownerUuid, ownerUuid), isNull(genre.deletedAt), notExists(tx.select({ id: itemGenres.itemUuid }).from(itemGenres).where(eq(itemGenres.genreUuid, genre.uuid))))).returning({ id: genre.uuid })
        : relationType === "publisher"
          ? tx.update(publisher).set({ deletedAt: now, updatedAt: now }).where(and(eq(publisher.uuid, id), eq(publisher.ownerUuid, ownerUuid), isNull(publisher.deletedAt), notExists(tx.select({ id: itemPublishers.itemUuid }).from(itemPublishers).where(eq(itemPublishers.publisherUuid, publisher.uuid))))).returning({ id: publisher.uuid })
          : tx.update(location).set({ deletedAt: now, updatedAt: now }).where(and(eq(location.uuid, id), eq(location.ownerUuid, ownerUuid), isNull(location.deletedAt), notExists(tx.select({ id: item.uuid }).from(item).where(eq(item.locationUuid, location.uuid))))).returning({ id: location.uuid });
  });
  if (!rows.length) return { success: false as const };
  for (const path of ["/itens", "/autores", "/generos", "/editoras", "/localizacoes"]) revalidatePath(path);
  return { success: true as const };
}
