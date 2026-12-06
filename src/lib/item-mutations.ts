"use server";

import "server-only";
import { revalidatePath } from "next/cache";
import type { ItemFormValues } from "@/dto/item-form";
import { saveItemFor } from "@/lib/item-save";
import { getSession } from "@/lib/session";
import { removeItemFor } from "@/lib/item-remove";
import { reportServerError } from "@/lib/rollbar-server";
import { z } from "zod";

export async function saveItem(input: ItemFormValues, itemUuid?: string) {
  const session = await getSession();
  if (!session) throw new Error("Não autorizado.");
  let result: Awaited<ReturnType<typeof saveItemFor>>;
  try {
    result = await saveItemFor(session.user.id, input, itemUuid);
  } catch (error) {
    await reportServerError(error, { operation: "saveItem", itemUuid: itemUuid ?? "new" });
    throw error;
  }
  revalidatePath("/itens");
  revalidatePath("/bibliotecas");
  revalidatePath("/inicio");
  for (const path of ["/autores", "/generos", "/editoras", "/localizacoes"]) revalidatePath(path);
  return result;
}

export async function removeItem(itemUuid: string) {
  const session = await getSession();
  if (!session) throw new Error("Não autorizado.");
  await removeItemFor(session.user.id, z.uuid().parse(itemUuid));
  revalidatePath("/itens");
  revalidatePath("/inicio");
  revalidatePath("/bibliotecas");
}
