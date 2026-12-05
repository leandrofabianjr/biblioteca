"use server";

import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { library, libraryShare, user } from "@/db/schema";
import { withDatabaseTransaction } from "@/db/transaction";
import { libraryNameSchema, libraryShareSchema } from "@/dto/library";
import { getSession } from "@/lib/session";
import { removeOwnedLibrary } from "@/lib/library-remove";
import { leaveSharedLibrary } from "@/lib/library-leave";

async function identity() {
  const session = await getSession();
  if (!session) throw new Error("Não autorizado.");
  return session.user;
}

function refresh() { revalidatePath("/bibliotecas"); revalidatePath("/itens"); revalidatePath("/inicio"); }

export async function saveLibrary(input: unknown, id?: string) {
  const actor = await identity();
  const { name } = libraryNameSchema.parse(input);
  const libraryId = id === undefined ? undefined : z.uuid().parse(id);
  await withDatabaseTransaction(async (tx) => {
    if (libraryId) {
      const result = await tx.update(library).set({ name, updatedAt: new Date().toISOString() }).where(and(eq(library.uuid, libraryId), eq(library.ownerUuid, actor.id), isNull(library.deletedAt))).returning({ id: library.uuid });
      if (!result.length) throw new Error("Biblioteca indisponível.");
    } else {
      await tx.insert(library).values({ ownerUuid: actor.id, name });
    }
  });
  refresh();
}

export async function shareLibrary(id: string, input: unknown) {
  const actor = await identity();
  const libraryId = z.uuid().parse(id);
  const { email } = libraryShareSchema.parse(input);
  await withDatabaseTransaction(async (tx) => {
    const [owned] = await tx.select({ uuid: library.uuid }).from(library).where(and(eq(library.uuid, libraryId), eq(library.ownerUuid, actor.id), isNull(library.deletedAt))).for("update");
    if (!owned) throw new Error("Biblioteca indisponível.");
    const [current] = await tx.select({ email: user.email }).from(user).where(and(eq(user.id, actor.id), isNull(user.deletedAt)));
    if (!current || current.email.trim().toLowerCase() === email) throw new Error("E-mail indisponível.");
    await tx.insert(libraryShare).values({ libraryUuid: libraryId, email });
  });
  refresh();
}

export async function revokeLibraryShare(id: string, shareId: string) {
  const actor = await identity();
  const libraryId = z.uuid().parse(id);
  const target = z.uuid().parse(shareId);
  await withDatabaseTransaction(async (tx) => {
    const [owned] = await tx.select({ uuid: library.uuid }).from(library).where(and(eq(library.uuid, libraryId), eq(library.ownerUuid, actor.id), isNull(library.deletedAt))).for("update");
    if (!owned) throw new Error("Biblioteca indisponível.");
    const removed = await tx.update(libraryShare).set({ deletedAt: new Date().toISOString() }).where(and(eq(libraryShare.uuid, target), eq(libraryShare.libraryUuid, libraryId), isNull(libraryShare.deletedAt))).returning({ id: libraryShare.uuid });
    if (!removed.length) throw new Error("Compartilhamento indisponível.");
  });
  refresh();
}

export async function leaveLibrary(id: string) {
  const actor = await identity();
  const libraryId = z.uuid().parse(id);
  await leaveSharedLibrary(actor.id, libraryId);
  refresh();
}

export async function removeLibrary(id: string) {
  const actor = await identity();
  const libraryId = z.uuid().parse(id);
  await removeOwnedLibrary(actor.id, libraryId);
  refresh();
}
