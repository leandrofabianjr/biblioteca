import "server-only";

import { and, eq, isNull } from "drizzle-orm";
import { item, library, libraryShare, place } from "@/db/schema";
import { withDatabaseTransaction } from "@/db/transaction";

/** Chamado apenas pelo ponto de entrada autenticado; valida a propriedade. */
export async function removeOwnedLibrary(actorId: string, libraryId: string) {
  await withDatabaseTransaction(async (tx) => {
    const [owned] = await tx.select({ isDefault: library.isDefault }).from(library)
      .where(and(eq(library.uuid, libraryId), eq(library.ownerUuid, actorId), isNull(library.deletedAt))).for("update");
    if (!owned || owned.isDefault) throw new Error("Biblioteca indisponível.");
    const [linkedItem] = await tx.select({ id: item.uuid }).from(item).where(eq(item.libraryUuid, libraryId)).limit(1);
    const [linkedPlace] = await tx.select({ id: place.uuid }).from(place).where(eq(place.libraryUuid, libraryId)).limit(1);
    if (linkedItem || linkedPlace) throw new Error("A biblioteca possui itens ou locais.");
    const now = new Date().toISOString();
    await tx.update(libraryShare).set({ deletedAt: now }).where(and(eq(libraryShare.libraryUuid, libraryId), isNull(libraryShare.deletedAt)));
    await tx.update(library).set({ deletedAt: now, updatedAt: now }).where(eq(library.uuid, libraryId));
  });
}
