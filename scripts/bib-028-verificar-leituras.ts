// Exercita consultas reais após o corte sem gravar ou imprimir dados pessoais.
import assert from "node:assert/strict";
import { loadEnvConfig } from "@next/env";
import { neon } from "@neondatabase/serverless";

async function main() {
  loadEnvConfig(process.cwd());
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não configurada.");
  const sql = neon(process.env.DATABASE_URL);
  const [actor] = await sql.query(`SELECT u.uuid AS id FROM "user" u
    WHERE u."deletedAt" IS NULL AND EXISTS (SELECT 1 FROM item i WHERE i."ownerUuid"=u.uuid AND i."deletedAt" IS NULL)
    ORDER BY u.uuid LIMIT 1`);
  if (!actor) throw new Error("Nenhum usuário ativo com item disponível para verificar as consultas.");
  const { getLibraries } = await import("../src/lib/library-data");
  const { getItemList } = await import("../src/lib/item-list");
  const { getItemDetail } = await import("../src/lib/item-detail");
  const { getItemFormData } = await import("../src/lib/item-form-data");
  const { getDashboardTotals } = await import("../src/lib/dashboard");
  const { getRelationList } = await import("../src/lib/relation-data");
  const [libraries, list, totals, form, authors] = await Promise.all([
    getLibraries(actor.id), getItemList(actor.id, {}), getDashboardTotals(actor.id),
    getItemFormData(actor.id), getRelationList("author", actor.id, {}),
  ]);
  assert.ok(libraries.some((entry) => entry.isOwner && entry.isDefault));
  assert.equal(list.result.total, totals.items);
  assert.ok(list.result.total > 0 && form && authors.result.total >= 0);
  const own = list.result.items.find((entry) => entry.canEdit);
  if (own) {
    const [detail, editForm] = await Promise.all([getItemDetail(actor.id, own.uuid), getItemFormData(actor.id, own.uuid)]);
    assert.ok(detail?.canEdit && editForm);
  }
  console.log(JSON.stringify({ libraries: libraries.length, accessibleItems: totals.items, globalAuthors: authors.result.total, checkedOwnItem: Boolean(own), result: "OK" }));
}
main().catch((error) => { console.error(error instanceof Error ? error.message : "Falha na verificação de leituras."); process.exitCode = 1; });
