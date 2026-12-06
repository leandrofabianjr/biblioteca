import "server-only";

import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { itemPlace, library, place } from "@/db/schema";
import { withDatabaseTransaction } from "@/db/transaction";
import { placeInputSchema } from "@/dto/place";

export async function savePlaceFor(actorId: string, input: unknown, placeId?: string) {
  const values = placeInputSchema.parse(input);
  const id = placeId === undefined ? crypto.randomUUID() : z.uuid().parse(placeId);
  await withDatabaseTransaction(async (tx) => {
    // A mesma linha também é bloqueada pelas gravações de itens e revogações.
    const [owned] = await tx.select({ uuid: library.uuid }).from(library)
      .where(and(eq(library.uuid, values.libraryId), eq(library.ownerUuid, actorId), isNull(library.deletedAt))).for("update");
    if (!owned) throw new Error("Biblioteca indisponível.");
    const places = await tx.select({ id: place.uuid, parentId: place.parentUuid }).from(place)
      .where(and(eq(place.libraryUuid, values.libraryId), isNull(place.deletedAt)));
    const parents = new Map(places.map((entry) => [entry.id, entry.parentId]));
    if (placeId && !parents.has(id)) throw new Error("Local indisponível.");
    const visited = new Set<string>([id]);
    let parent = values.parentId;
    while (parent !== null) {
      if (visited.has(parent)) throw new Error("A hierarquia não pode conter ciclos.");
      if (!parents.has(parent)) throw new Error("Local pai indisponível.");
      visited.add(parent);
      parent = parents.get(parent) ?? null;
    }
    if (placeId) {
      await tx.update(place).set({ description: values.description, parentUuid: values.parentId, updatedAt: new Date().toISOString() })
        .where(and(eq(place.uuid, id), eq(place.libraryUuid, values.libraryId), isNull(place.deletedAt)));
    } else {
      await tx.insert(place).values({ uuid: id, libraryUuid: values.libraryId, description: values.description, parentUuid: values.parentId });
    }
  });
  return { id };
}

export async function removePlaceFor(actorId: string, libraryId: string, placeId: string) {
  z.uuid().parse(libraryId);
  z.uuid().parse(placeId);
  return withDatabaseTransaction(async (tx) => {
    const [owned] = await tx.select({ uuid: library.uuid }).from(library)
      .where(and(eq(library.uuid, libraryId), eq(library.ownerUuid, actorId), isNull(library.deletedAt))).for("update");
    if (!owned) throw new Error("Biblioteca indisponível.");
    const [target] = await tx.select({ id: place.uuid }).from(place)
      .where(and(eq(place.uuid, placeId), eq(place.libraryUuid, libraryId), isNull(place.deletedAt))).for("update");
    if (!target) throw new Error("Local indisponível.");
    const [children, items] = await Promise.all([
      tx.select({ id: place.uuid }).from(place).where(and(eq(place.parentUuid, placeId), isNull(place.deletedAt))).limit(1),
      tx.select({ id: itemPlace.uuid }).from(itemPlace).where(and(eq(itemPlace.placeUuid, placeId), isNull(itemPlace.endedAt))).limit(1),
    ]);
    if (children.length || items.length) return { success: false as const };
    const now = new Date().toISOString();
    await tx.update(place).set({ deletedAt: now, updatedAt: now }).where(eq(place.uuid, placeId));
    return { success: true as const };
  });
}
