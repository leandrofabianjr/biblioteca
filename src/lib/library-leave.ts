import "server-only";

import { and, eq, isNull, sql } from "drizzle-orm";
import { library, libraryShare, user } from "@/db/schema";
import { withDatabaseTransaction } from "@/db/transaction";

/** Chamado pelo ponto de entrada autenticado; valida o acesso atual. */
export async function leaveSharedLibrary(actorId: string, libraryId: string) {
  await withDatabaseTransaction(async (tx) => {
    const [target] = await tx.select({ owner: library.ownerUuid }).from(library)
      .where(and(eq(library.uuid, libraryId), isNull(library.deletedAt))).for("update");
    const [current] = await tx.select({ email: user.email, verified: user.emailVerified }).from(user)
      .where(and(eq(user.id, actorId), isNull(user.deletedAt))).for("update");
    if (!target || target.owner === actorId || !current?.verified) throw new Error("Biblioteca indisponível.");
    const removed = await tx.update(libraryShare).set({ deletedAt: new Date().toISOString() })
      .where(and(eq(libraryShare.libraryUuid, libraryId), isNull(libraryShare.deletedAt), sql`lower(btrim(${libraryShare.email})) = lower(btrim(${current.email}))`))
      .returning({ id: libraryShare.uuid });
    if (!removed.length) throw new Error("Compartilhamento indisponível.");
  });
}
