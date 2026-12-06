import "server-only";

import { headers } from "next/headers";
import { connection } from "next/server";

import { auth } from "@/lib/auth";

export async function getSession() {
  // Consultar a sessão somente durante uma requisição real evita que a busca
  // no banco continue depois que a pré-renderização parcial é interrompida.
  await connection();
  return auth.api.getSession({
    headers: await headers(),
  });
}
