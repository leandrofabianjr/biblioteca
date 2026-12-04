import assert from "node:assert/strict";
import test from "node:test";

import { bookSearchSchema } from "../src/dto/book-search";
import { queryBooks } from "../src/lib/book-search-service";

const query = bookSearchSchema.parse({ title: "Livro", startIndex: 10 });

test("envia a chave no cabeçalho, preserva a página e não armazena a resposta em cache", async () => {
  const request: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    assert.equal(url.searchParams.get("startIndex"), "10");
    assert.equal(url.searchParams.get("key"), null);
    assert.equal(new Headers(init?.headers).get("x-goog-api-key"), "chave-de-teste");
    assert.equal(init?.cache, "no-store");
    return Response.json({ totalItems: 0 });
  };
  assert.deepEqual(await queryBooks(query, "chave-de-teste", request), { ok: true, data: { totalItems: 0, items: [] } });
});

test("distingue limite da API, falha de rede e resposta inválida", async () => {
  const quota: typeof fetch = async () => Response.json({ error: { errors: [{ reason: "rateLimitExceeded" }] } }, { status: 403 });
  const network: typeof fetch = async () => { throw new Error("network"); };
  const invalid: typeof fetch = async () => Response.json({ totalItems: "inválido" });
  assert.deepEqual(await queryBooks(query, "chave", quota), { ok: false, error: "limit" });
  assert.deepEqual(await queryBooks(query, "chave", network), { ok: false, error: "unavailable" });
  assert.deepEqual(await queryBooks(query, "chave", invalid), { ok: false, error: "unavailable" });
});
