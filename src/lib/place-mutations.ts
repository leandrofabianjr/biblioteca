"use server";

import "server-only";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/session";
import { removePlaceFor, savePlaceFor } from "@/lib/place-write";

async function userId() {
  const session = await getSession();
  if (!session) throw new Error("Não autorizado.");
  return session.user.id;
}

export async function savePlace(input: unknown, id?: string) {
  const result = await savePlaceFor(await userId(), input, id);
  for (const path of ["/localizacoes", "/itens", "/inicio"]) revalidatePath(path);
  return result;
}

export async function removePlace(libraryId: string, id: string) {
  const result = await removePlaceFor(await userId(), libraryId, id);
  if (result.success) for (const path of ["/localizacoes", "/itens", "/inicio"]) revalidatePath(path);
  return result;
}
