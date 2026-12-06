"use server";

import "server-only";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/session";
import { mergeDuplicatesFor } from "@/lib/duplicate-merge";

export async function mergeDuplicates(input: unknown) {
  const session = await getSession();
  if (!session) throw new Error("Não autorizado.");
  await mergeDuplicatesFor(session.user.id, input);
  for (const path of ["/inicio", "/itens", "/autores", "/generos", "/editoras", "/duplicados"]) revalidatePath(path);
}
