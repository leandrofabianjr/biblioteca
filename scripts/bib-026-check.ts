import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { Pool } from "@neondatabase/serverless";
import type { ItemFormValues } from "../src/dto/item-form";

async function main() {
  loadEnvConfig(process.cwd());
  const { mergeDuplicatesFor, mergeDuplicatesInTransaction } = await import("../src/lib/duplicate-merge");
  const { withDatabaseTransaction } = await import("../src/db/transaction");
  const { getDuplicateCandidates } = await import("../src/lib/duplicate-data");
  const { saveItemFor } = await import("../src/lib/item-save");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  const admin = randomUUID(), normal = randomUUID(), library = randomUUID();
  const itemIds = [randomUUID(), randomUUID(), randomUUID()];
  const groups = (["author", "genre", "publisher"] as const).map((type) => ({ type, keep: randomUUID(), duplicate: randomUUID() }));
  const mapping = { author: ["item_authors", "authorUuid", "name"], genre: ["item_genres", "genreUuid", "description"], publisher: ["item_publishers", "publisherUuid", "name"] } as const;
  let created = false;
  try {
    await client.query("BEGIN");
    for (const id of [admin, normal]) await client.query('INSERT INTO "user" (uuid,name,email,email_verified) VALUES ($1,$2,$3,true)', [id, "Teste BIB026", `bib026-${id}@example.invalid`]);
    await client.query('INSERT INTO special_user ("userUuid",type) VALUES ($1,$2)', [admin, "ADM"]);
    await client.query('INSERT INTO library (uuid,"ownerUuid",name) VALUES ($1,$2,$3)', [library, normal, "Biblioteca temporária BIB026"]);
    for (const [index, id] of itemIds.entries()) await client.query('INSERT INTO item (uuid,"ownerUuid","libraryUuid",description,year,"deletedAt") VALUES ($1,$2,$3,$4,2020,CASE WHEN $5 THEN now() ELSE NULL END)', [id, normal, library, `Item BIB026 ${index}`, index === 1]);
    for (const group of groups) {
      const [join, column, name] = mapping[group.type];
      await client.query(`INSERT INTO ${group.type} (uuid,"ownerUuid",${name}) VALUES ($1,$3,$4),($2,$3,$5)`, [group.keep, group.duplicate, normal, `Principal ${group.type} BIB026`, `Duplicado ${group.type} BIB026`]);
      await client.query(`INSERT INTO ${join} ("itemUuid","${column}") VALUES ($1,$3),($1,$4),($2,$4)`, [itemIds[0], itemIds[1], group.keep, group.duplicate]);
    }
    await client.query("COMMIT"); created = true;
    await assert.rejects(getDuplicateCandidates(normal, "author"), /Não autorizado/);
    for (const group of groups) {
      const candidates = await getDuplicateCandidates(admin, group.type);
      assert.equal(candidates.find((entry) => entry.id === group.duplicate)?.items, 2);
      assert.equal(candidates.find((entry) => entry.id === group.keep)?.items, 1);
    }
    for (const group of groups) {
      const [join, column] = mapping[group.type];
      const input = { type: group.type, keepId: group.keep, removeIds: [group.duplicate] };
      await assert.rejects(mergeDuplicatesFor(normal, input), /Não autorizado/);
      await assert.rejects(mergeDuplicatesFor(admin, { ...input, removeIds: [group.keep] }));
      await assert.rejects(mergeDuplicatesFor(admin, { ...input, removeIds: [group.duplicate, randomUUID()] }));
      await assert.rejects(withDatabaseTransaction(async (tx) => {
        await mergeDuplicatesInTransaction(tx, input);
        throw new Error("Falha simulada após a mesclagem.");
      }), /Falha simulada/);
      assert.equal((await client.query(`SELECT count(*)::int AS total FROM ${group.type} WHERE uuid=$1`, [group.duplicate])).rows[0].total, 1);
      assert.equal((await client.query(`SELECT count(*)::int AS total FROM ${join} WHERE "${column}"=$1`, [group.duplicate])).rows[0].total, 2);
      if (group.type === "author") {
        await client.query("BEGIN");
        await client.query('SELECT uuid FROM author WHERE uuid=$1 FOR UPDATE', [group.duplicate]);
        const pending = mergeDuplicatesFor(admin, input);
        await new Promise((resolve) => setTimeout(resolve, 200));
        await client.query('INSERT INTO item_authors ("itemUuid","authorUuid") VALUES ($1,$2)', [itemIds[2], group.duplicate]);
        await client.query("COMMIT");
        await pending;
      } else await mergeDuplicatesFor(admin, input);
      const result = await client.query(`SELECT "itemUuid" AS id FROM ${join} WHERE "${column}"=$1 ORDER BY "itemUuid"`, [group.keep]);
      assert.equal(result.rowCount, group.type === "author" ? 3 : 2);
      assert.ok(result.rows.some((entry) => entry.id === itemIds[1]));
      assert.equal((await client.query(`SELECT count(*)::int AS total FROM ${group.type} WHERE uuid=$1`, [group.duplicate])).rows[0].total, 0);
      assert.equal((await client.query(`SELECT "ownerUuid" FROM ${group.type} WHERE uuid=$1`, [group.keep])).rows[0].ownerUuid, normal);
    }
    const payload: ItemFormValues = { libraryUuid: library, description: "Formulário antigo", year: 2020, locationUuid: null, authorIds: [groups[0].duplicate], genreIds: [], publisherIds: [], isbn: null, coverUrl: null, subtitle: null, synopsis: null, language: null, pageCount: null, googleBooksVolumeId: null, newRelations: [] };
    await assert.rejects(saveItemFor(normal, payload));
    console.log("Mesclagem, permissões, vínculos, concorrência e formulário antigo: OK.");
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally {
    if (created) {
      await client.query("BEGIN");
      try {
        const users = await client.query('SELECT uuid FROM "user" WHERE uuid=ANY($1::uuid[]) AND name=$2 AND email=\'bib026-\' || uuid::text || \'@example.invalid\' FOR UPDATE', [[admin, normal], "Teste BIB026"]);
        if (users.rowCount !== 2) throw Error("Identidade dos dados temporários não corresponde.");
        for (const group of groups) { const [join, column] = mapping[group.type]; await client.query(`DELETE FROM ${join} WHERE "itemUuid"=ANY($1::uuid[]) AND "${column}"=ANY($2::uuid[])`, [itemIds, [group.keep, group.duplicate]]); await client.query(`DELETE FROM ${group.type} WHERE uuid=ANY($1::uuid[]) AND "ownerUuid"=$2`, [[group.keep, group.duplicate], normal]); }
        await client.query('DELETE FROM item WHERE uuid=ANY($1::uuid[]) AND "libraryUuid"=$2', [itemIds, library]);
        await client.query('DELETE FROM library WHERE uuid=$1 AND "ownerUuid"=$2', [library, normal]);
        await client.query('DELETE FROM special_user WHERE "userUuid"=$1 AND type=$2', [admin, "ADM"]);
        await client.query('DELETE FROM "user" WHERE uuid=ANY($1::uuid[]) AND name=$2', [[admin, normal], "Teste BIB026"]);
        await client.query("COMMIT"); console.log("Dados temporários removidos.");
      } catch (error) { await client.query("ROLLBACK"); throw error; }
    }
    client.release(); await pool.end();
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
