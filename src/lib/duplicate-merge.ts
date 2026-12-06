import "server-only";

import { and, asc, inArray, isNull, sql } from "drizzle-orm";
import { author, genre, publisher, itemAuthors, itemGenres, itemPublishers } from "@/db/schema";
import { withDatabaseTransaction, type Transaction } from "@/db/transaction";
import { duplicateMergeSchema, type DuplicateMergeInput } from "@/dto/duplicate-merge";
import { isAdministrator } from "@/lib/administrator";

export async function mergeDuplicatesFor(actorId: string, input: unknown) {
  const values = duplicateMergeSchema.parse(input);
  if (!await isAdministrator(actorId)) throw new Error("Não autorizado.");
  await withDatabaseTransaction((tx) => mergeDuplicatesInTransaction(tx, values));
}

// Operação interna: o chamador verifica a autorização e valida a entrada.
export async function mergeDuplicatesInTransaction(tx: Transaction, values: DuplicateMergeInput) {
  const table = values.type === "author" ? author : values.type === "genre" ? genre : publisher;
  const relation = values.type === "author" ? itemAuthors : values.type === "genre" ? itemGenres : itemPublishers;
  const column = values.type === "author" ? itemAuthors.authorUuid : values.type === "genre" ? itemGenres.genreUuid : itemPublishers.publisherUuid;
  const ids = [values.keepId, ...values.removeIds];
  const rows = await tx.select({ id: table.uuid }).from(table)
    .where(and(inArray(table.uuid, ids), isNull(table.deletedAt))).orderBy(asc(table.uuid)).for("update");
  if (rows.length !== ids.length) throw new Error("Um dos cadastros não está mais disponível. Atualize a página.");
  // Os bloqueios são compartilhados com a gravação de itens; a consulta de
  // vínculos usa um snapshot novo após obter todos os bloqueios.
  await tx.execute(sql`INSERT INTO ${relation} (${sql.identifier("itemUuid")}, ${sql.identifier(column.name)})
    SELECT DISTINCT ${relation.itemUuid}, ${values.keepId}::uuid FROM ${relation}
    WHERE ${inArray(column, values.removeIds)} ON CONFLICT DO NOTHING`);
  await tx.execute(sql`DELETE FROM ${relation} WHERE ${inArray(column, values.removeIds)}`);
  await tx.delete(table).where(inArray(table.uuid, values.removeIds));
}
