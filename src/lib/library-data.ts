import "server-only";

import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { library, libraryShare, user } from "@/db/schema";
import type { LibraryListEntry } from "@/dto/library";
import { accessibleLibrary } from "@/lib/library-access";

export async function getLibraries(userId: string): Promise<LibraryListEntry[]> {
  const rows = await db.select({ id: library.uuid, name: library.name, ownerId: library.ownerUuid, ownerName: user.name, isDefault: library.isDefault })
    .from(library).innerJoin(user, eq(user.id, library.ownerUuid))
    .where(accessibleLibrary(library.uuid, userId))
    .orderBy(asc(library.name), asc(library.uuid));
  const shares = await db.select({ id: libraryShare.uuid, libraryId: libraryShare.libraryUuid, email: libraryShare.email })
    .from(libraryShare).innerJoin(library, eq(library.uuid, libraryShare.libraryUuid))
    .where(and(eq(library.ownerUuid, userId), isNull(library.deletedAt), isNull(libraryShare.deletedAt))).orderBy(asc(libraryShare.email));
  return rows.map((row) => ({ id: row.id, name: row.name, ownerName: row.ownerName, isDefault: row.isDefault, isOwner: row.ownerId === userId, shares: shares.filter((share) => share.libraryId === row.id).map(({ id, email }) => ({ id, email })) }));
}
