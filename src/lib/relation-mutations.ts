"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/session";
import { createRelationFor, removeRelationFor, updateRelationFor } from "@/lib/relation-write";

async function actorId() {
  const session = await getSession();
  if (!session) throw new Error("Não autorizado.");
  return session.user.id;
}

function revalidateRelations() {
  for (const path of ["/itens", "/autores", "/generos", "/editoras", "/localizacoes"]) revalidatePath(path);
}

export async function createRelation(type: unknown, input: unknown) {
  const result = await createRelationFor(await actorId(), type, input);
  revalidateRelations();
  return result;
}

export async function updateRelation(type: unknown, uuid: unknown, input: unknown) {
  await updateRelationFor(await actorId(), type, uuid, input);
  revalidateRelations();
}

export async function removeRelation(type: unknown, uuid: unknown) {
  const result = await removeRelationFor(await actorId(), type, uuid);
  if (result.success) revalidateRelations();
  return result;
}
