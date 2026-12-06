import "server-only";

import { and, eq, isNull, notExists } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { withDatabaseTransaction } from "@/db/transaction";
import { author, genre, itemAuthors, itemGenres, itemPublishers, publisher } from "@/db/schema";
import { relationCreateSchema, relationTypeSchema } from "@/dto/relation-create";
import { isAdministrator } from "@/lib/administrator";

export async function createRelationFor(ownerUuid: string, type: unknown, input: unknown) {
  const relationType = relationTypeSchema.parse(type);
  if (relationType === "location") throw new Error("Use o cadastro de locais da biblioteca.");
  const { label } = relationCreateSchema.parse(input);
  const rows = relationType === "author"
    ? await db.insert(author).values({ ownerUuid, name: label }).returning({ id: author.uuid, label: author.name })
    : relationType === "genre"
      ? await db.insert(genre).values({ ownerUuid, description: label }).returning({ id: genre.uuid, label: genre.description })
      : await db.insert(publisher).values({ ownerUuid, name: label }).returning({ id: publisher.uuid, label: publisher.name });
  return rows[0];
}

export async function updateRelationFor(ownerUuid: string, type: unknown, uuid: unknown, input: unknown) {
  const relationType = relationTypeSchema.parse(type);
  if (relationType === "location") throw new Error("Use o cadastro de locais da biblioteca.");
  const id = z.uuid().parse(uuid);
  const { label } = relationCreateSchema.parse(input);
  const updatedAt = new Date().toISOString();
  if (!await isAdministrator(ownerUuid)) throw new Error("Não autorizado.");
  const rows = relationType === "author"
    ? await db.update(author).set({ name: label, updatedAt }).where(and(eq(author.uuid, id), isNull(author.deletedAt))).returning({ id: author.uuid })
    : relationType === "genre"
      ? await db.update(genre).set({ description: label, updatedAt }).where(and(eq(genre.uuid, id), isNull(genre.deletedAt))).returning({ id: genre.uuid })
      : await db.update(publisher).set({ name: label, updatedAt }).where(and(eq(publisher.uuid, id), isNull(publisher.deletedAt))).returning({ id: publisher.uuid });
  if (!rows.length) throw new Error("Registro não encontrado.");
}

export async function removeRelationFor(ownerUuid: string, type: unknown, uuid: unknown) {
  const relationType = relationTypeSchema.parse(type);
  if (relationType === "location") throw new Error("Use o cadastro de locais da biblioteca.");
  const id = z.uuid().parse(uuid);
  if (!await isAdministrator(ownerUuid)) throw new Error("Não autorizado.");
  const rows = await withDatabaseTransaction(async (tx) => {
    const table = relationType === "author" ? author : relationType === "genre" ? genre : publisher;
    const [locked] = await tx.select({ uuid: table.uuid }).from(table)
      .where(and(eq(table.uuid, id), isNull(table.deletedAt))).for("update");
    if (!locked) return [];
    // A verificação usa um novo snapshot depois de obter o bloqueio do registro.
    const now = new Date().toISOString();
    return relationType === "author"
      ? tx.update(author).set({ deletedAt: now, updatedAt: now }).where(and(eq(author.uuid, id), isNull(author.deletedAt), notExists(tx.select({ id: itemAuthors.itemUuid }).from(itemAuthors).where(eq(itemAuthors.authorUuid, author.uuid))))).returning({ id: author.uuid })
      : relationType === "genre"
        ? tx.update(genre).set({ deletedAt: now, updatedAt: now }).where(and(eq(genre.uuid, id), isNull(genre.deletedAt), notExists(tx.select({ id: itemGenres.itemUuid }).from(itemGenres).where(eq(itemGenres.genreUuid, genre.uuid))))).returning({ id: genre.uuid })
        : tx.update(publisher).set({ deletedAt: now, updatedAt: now }).where(and(eq(publisher.uuid, id), isNull(publisher.deletedAt), notExists(tx.select({ id: itemPublishers.itemUuid }).from(itemPublishers).where(eq(itemPublishers.publisherUuid, publisher.uuid))))).returning({ id: publisher.uuid });
  });
  if (!rows.length) return { success: false as const };
  return { success: true as const };
}
