import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { Pool } from "@neondatabase/serverless";

async function main() {
  loadEnvConfig(process.cwd());
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não configurada.");
  const { getLibraries } = await import("../src/lib/library-data");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  const owner = randomUUID(); const receiver = randomUUID(); const outsider = randomUUID(); const libraryId = randomUUID();
  const ids = [owner, receiver, outsider];
  let created = false;
  try {
    await client.query("BEGIN");
    for (const id of ids) await client.query('INSERT INTO "user" (uuid, name, email, email_verified) VALUES ($1, $2, $3, true)', [id, "Teste BIB022 acesso", `bib022-access-${id}@example.invalid`]);
    await client.query('INSERT INTO library (uuid, "ownerUuid", name) VALUES ($1, $2, $3)', [libraryId, owner, "Biblioteca temporária BIB022"]);
    await client.query('INSERT INTO library_share ("libraryUuid", email) VALUES ($1, $2)', [libraryId, `  BIB022-ACCESS-${receiver}@EXAMPLE.INVALID  `]);
    await client.query("COMMIT"); created = true;
    assert.ok((await getLibraries(owner)).some((entry) => entry.id === libraryId && entry.isOwner && entry.shares.length === 1));
    assert.ok((await getLibraries(receiver)).some((entry) => entry.id === libraryId && !entry.isOwner && entry.shares.length === 0));
    assert.ok(!(await getLibraries(outsider)).some((entry) => entry.id === libraryId));
    await client.query('UPDATE "user" SET email=$2 WHERE uuid=$1', [receiver, `changed-${receiver}@example.invalid`]);
    assert.ok(!(await getLibraries(receiver)).some((entry) => entry.id === libraryId));
    await client.query('UPDATE "user" SET email=$2 WHERE uuid=$1', [receiver, `bib022-access-${receiver}@example.invalid`]);
    await client.query('UPDATE "user" SET email_verified=false WHERE uuid=$1', [receiver]);
    assert.ok(!(await getLibraries(receiver)).some((entry) => entry.id === libraryId));
    await client.query('UPDATE "user" SET email_verified=true WHERE uuid=$1', [receiver]);
    await client.query('UPDATE library_share SET "deletedAt"=now() WHERE "libraryUuid"=$1', [libraryId]);
    assert.ok(!(await getLibraries(receiver)).some((entry) => entry.id === libraryId));
    console.log("Acesso de proprietário, compartilhado, terceiro, troca de e-mail, e-mail não verificado e revogação: OK.");
  } catch (error) {
    if (!created) await client.query("ROLLBACK");
    throw error;
  } finally {
    if (created) {
      await client.query("BEGIN");
      try {
        const rows = await client.query('SELECT uuid FROM "user" WHERE uuid=ANY($1::uuid[]) AND name=$2 AND (email=\'bib022-access-\' || uuid::text || \'@example.invalid\' OR email=\'changed-\' || uuid::text || \'@example.invalid\') FOR UPDATE', [ids, "Teste BIB022 acesso"]);
        if (rows.rowCount !== ids.length) throw new Error("Identidade dos dados temporários não corresponde; limpeza interrompida.");
        await client.query('DELETE FROM library_share WHERE "libraryUuid"=$1', [libraryId]);
        await client.query('DELETE FROM library WHERE uuid=$1 AND "ownerUuid"=$2', [libraryId, owner]);
        await client.query('DELETE FROM "user" WHERE uuid=ANY($1::uuid[]) AND name=$2', [ids, "Teste BIB022 acesso"]);
        await client.query("COMMIT");
        console.log("Dados temporários removidos.");
      } catch (error) { await client.query("ROLLBACK"); throw error; }
    }
    client.release(); await pool.end();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
