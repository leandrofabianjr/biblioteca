import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { item, library } from "@/db/schema";
import { withDatabaseTransaction } from "@/db/transaction";
import { accessibleLibrary } from "@/lib/library-access";

/** O ponto de entrada fornece o usuário autenticado. */
export async function removeItemFor(actorId: string, itemId: string) {
  await withDatabaseTransaction(async (tx) => {
    const [record] = await tx.select({ libraryId: item.libraryUuid }).from(item)
      .where(and(eq(item.uuid, itemId), eq(item.ownerUuid, actorId), isNull(item.deletedAt))).for("update");
    if (!record) throw new Error("Item indisponível.");
    const [locked] = await tx.select({ uuid: library.uuid }).from(library)
      .where(and(eq(library.uuid, record.libraryId), isNull(library.deletedAt))).for("update");
    if (!locked) throw new Error("Biblioteca indisponível.");
    const [allowed] = await tx.select({ uuid: library.uuid }).from(library)
      .where(and(eq(library.uuid, record.libraryId), accessibleLibrary(library.uuid, actorId))).limit(1);
    if (!allowed) throw new Error("Biblioteca indisponível.");
    const now = new Date().toISOString();
    await tx.update(item).set({ deletedAt: now, updatedAt: now }).where(eq(item.uuid, itemId));
  });
}
