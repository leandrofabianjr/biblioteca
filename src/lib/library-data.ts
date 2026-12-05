import "server-only";

import { and, asc, eq, exists, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { library, libraryShare, user } from "@/db/schema";
import type { LibraryListEntry } from "@/dto/library";

export async function getLibraries(userId: string): Promise<LibraryListEntry[]> {
  const [identity] = await db.select({ email: user.email, verified: user.emailVerified }).from(user)
    .where(and(eq(user.id, userId), isNull(user.deletedAt))).limit(1);
  if (!identity) return [];
  const shared = identity.verified ? exists(db.select({ id: libraryShare.uuid }).from(libraryShare).where(and(
    eq(libraryShare.libraryUuid, library.uuid), isNull(libraryShare.deletedAt),
    sql`lower(btrim(${libraryShare.email})) = lower(btrim(${identity.email}))`,
  ))) : undefined;
  const rows = await db.select({ id: library.uuid, name: library.name, ownerId: library.ownerUuid, ownerName: user.name, isDefault: library.isDefault })
    .from(library).innerJoin(user, eq(user.id, library.ownerUuid))
    .where(and(isNull(library.deletedAt), isNull(user.deletedAt), or(eq(library.ownerUuid, userId), shared)))
    .orderBy(asc(library.name), asc(library.uuid));
  const shares = await db.select({ id: libraryShare.uuid, libraryId: libraryShare.libraryUuid, email: libraryShare.email })
    .from(libraryShare).innerJoin(library, eq(library.uuid, libraryShare.libraryUuid))
    .where(and(eq(library.ownerUuid, userId), isNull(library.deletedAt), isNull(libraryShare.deletedAt))).orderBy(asc(libraryShare.email));
  return rows.map((row) => ({ id: row.id, name: row.name, ownerName: row.ownerName, isDefault: row.isDefault, isOwner: row.ownerId === userId, shares: shares.filter((share) => share.libraryId === row.id).map(({ id, email }) => ({ id, email })) }));
}
