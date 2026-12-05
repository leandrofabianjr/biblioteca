import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { and, eq } from "drizzle-orm";

async function main() {
  loadEnvConfig(process.cwd());
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não configurada.");
  const { getLibraries } = await import("../src/lib/library-data");
  const { getItemList } = await import("../src/lib/item-list");
  const { getItemDetail } = await import("../src/lib/item-detail");
  const { getItemFormData } = await import("../src/lib/item-form-data");
  const { accessibleLibrary } = await import("../src/lib/library-access");
  const { removeOwnedLibrary } = await import("../src/lib/library-remove");
  const { leaveSharedLibrary } = await import("../src/lib/library-leave");
  const { auth } = await import("../src/lib/auth");
  const { library } = await import("../src/db/schema");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  const owner = randomUUID(); const receiver = randomUUID(); const outsider = randomUUID(); const libraryId = randomUUID();
  const ownedItem = randomUUID(); const contributedItem = randomUUID();
  const authorId = randomUUID();
  const defaultLibrary = randomUUID(); const emptyLibrary = randomUUID(); const placeLibrary = randomUUID(); const leavingLibrary = randomUUID(); const placeId = randomUUID();
  const ids = [owner, receiver, outsider];
  let created = false;
  try {
    await client.query("BEGIN");
    for (const id of ids) await client.query('INSERT INTO "user" (uuid, name, email, email_verified) VALUES ($1, $2, $3, true)', [id, "Teste BIB022 acesso", `bib022-access-${id}@example.invalid`]);
    await client.query('INSERT INTO library (uuid, "ownerUuid", name) VALUES ($1, $2, $3)', [libraryId, owner, "Biblioteca temporária BIB022"]);
    await client.query('INSERT INTO library (uuid, "ownerUuid", name, "isDefault") VALUES ($1, $2, $3, true)', [defaultLibrary, owner, "Biblioteca padrão temporária"]);
    await client.query('INSERT INTO library (uuid, "ownerUuid", name) VALUES ($1, $2, $3), ($4, $2, $5)', [emptyLibrary, owner, "Biblioteca vazia temporária", placeLibrary, "Biblioteca com local temporária"]);
    await client.query('INSERT INTO library (uuid, "ownerUuid", name) VALUES ($1, $2, $3)', [leavingLibrary, owner, "Biblioteca para saída temporária"]);
    await client.query('INSERT INTO place (uuid, "libraryUuid", description) VALUES ($1, $2, $3)', [placeId, placeLibrary, "Local temporário"]);
    await client.query('INSERT INTO library_share ("libraryUuid", email) VALUES ($1, $2)', [emptyLibrary, `bib022-access-${receiver}@example.invalid`]);
    await client.query('INSERT INTO library_share ("libraryUuid", email) VALUES ($1, $2)', [leavingLibrary, `bib022-access-${receiver}@example.invalid`]);
    await client.query('INSERT INTO library_share ("libraryUuid", email) VALUES ($1, $2)', [libraryId, `  BIB022-ACCESS-${receiver}@EXAMPLE.INVALID  `]);
    await client.query('INSERT INTO item (uuid, "ownerUuid", "libraryUuid", description, year) VALUES ($1, $2, $3, $4, $5), ($6, $7, $3, $8, $5)', [ownedItem, owner, libraryId, "Item temporário do proprietário", 2026, contributedItem, receiver, "Item temporário do participante"]);
    await client.query('INSERT INTO author (uuid, "ownerUuid", name) VALUES ($1, $2, $3)', [authorId, owner, "Autor temporário BIB022"]);
    await client.query('INSERT INTO item_authors ("itemUuid", "authorUuid") VALUES ($1, $2)', [ownedItem, authorId]);
    await client.query("COMMIT"); created = true;
    const authContext = await auth.$context;
    const sessions = await Promise.all([authContext.internalAdapter.createSession(outsider), authContext.internalAdapter.createSession(outsider)]);
    assert.ok(sessions.every(Boolean));
    const defaults = await client.query('SELECT name FROM library WHERE "ownerUuid"=$1 AND "isDefault" AND "deletedAt" IS NULL', [outsider]);
    assert.equal(defaults.rowCount, 1);
    assert.equal(defaults.rows[0].name, "Biblioteca de Teste BIB022 acesso");
    await assert.rejects(removeOwnedLibrary(owner, defaultLibrary), /Biblioteca indisponível/);
    await assert.rejects(removeOwnedLibrary(owner, libraryId), /itens ou locais/);
    await assert.rejects(removeOwnedLibrary(owner, placeLibrary), /itens ou locais/);
    await assert.rejects(removeOwnedLibrary(outsider, emptyLibrary), /Biblioteca indisponível/);
    await assert.rejects(leaveSharedLibrary(owner, leavingLibrary), /Biblioteca indisponível/);
    await assert.rejects(leaveSharedLibrary(outsider, leavingLibrary), /Compartilhamento indisponível/);
    await leaveSharedLibrary(receiver, leavingLibrary);
    assert.ok(!(await getLibraries(receiver)).some((entry) => entry.id === leavingLibrary));
    const left = await client.query('SELECT "deletedAt" IS NOT NULL AS ended FROM library_share WHERE "libraryUuid"=$1', [leavingLibrary]);
    assert.equal(left.rows[0].ended, true);
    await removeOwnedLibrary(owner, emptyLibrary);
    const deleted = await client.query('SELECT l."deletedAt" IS NOT NULL AS library_deleted, s."deletedAt" IS NOT NULL AS share_deleted FROM library l JOIN library_share s ON s."libraryUuid"=l.uuid WHERE l.uuid=$1', [emptyLibrary]);
    assert.deepEqual(deleted.rows[0], { library_deleted: true, share_deleted: true });
    assert.ok((await getLibraries(owner)).some((entry) => entry.id === libraryId && entry.isOwner && entry.shares.length === 1));
    assert.ok((await getLibraries(receiver)).some((entry) => entry.id === libraryId && !entry.isOwner && entry.shares.length === 0));
    assert.ok(!(await getLibraries(outsider)).some((entry) => entry.id === libraryId));
    const list = await getItemList(receiver, { biblioteca: libraryId });
    assert.equal(list.result.total, 2);
    assert.ok(list.filters.authors.some((entry) => entry.id === authorId));
    assert.ok(!(await getItemList(outsider, {})).filters.authors.some((entry) => entry.id === authorId));
    assert.equal((await getItemList(receiver, { biblioteca: randomUUID() })).result.total, 0);
    assert.equal((await getItemList(receiver, { biblioteca: libraryId, pageSize: "1", page: "2" })).result.items.length, 1);
    assert.equal((await getItemList(receiver, { biblioteca: libraryId, search: "proprietário" })).result.total, 1);
    assert.equal(list.result.items.find((entry) => entry.uuid === ownedItem)?.canEdit, false);
    assert.equal(list.result.items.find((entry) => entry.uuid === contributedItem)?.canEdit, true);
    assert.deepEqual(list.result.items.find((entry) => entry.uuid === ownedItem)?.authors, ["Autor temporário BIB022"]);
    assert.equal((await getItemList(receiver, { biblioteca: libraryId, author: authorId })).result.total, 1);
    assert.deepEqual((await getItemDetail(receiver, ownedItem))?.authors, ["Autor temporário BIB022"]);
    assert.equal(await getItemDetail(outsider, ownedItem), null);
    assert.equal((await getItemList(outsider, { biblioteca: libraryId })).result.total, 0);
    assert.ok(await getItemFormData(receiver, contributedItem));
    assert.equal(await getItemFormData(receiver, ownedItem), null);
    await client.query('UPDATE "user" SET email=$2 WHERE uuid=$1', [receiver, `changed-${receiver}@example.invalid`]);
    assert.ok(!(await getLibraries(receiver)).some((entry) => entry.id === libraryId));
    await client.query('UPDATE "user" SET email=$2 WHERE uuid=$1', [receiver, `bib022-access-${receiver}@example.invalid`]);
    await client.query('UPDATE "user" SET email_verified=false WHERE uuid=$1', [receiver]);
    assert.ok(!(await getLibraries(receiver)).some((entry) => entry.id === libraryId));
    assert.equal((await getItemList(receiver, { biblioteca: libraryId })).result.total, 0);
    assert.equal(await getItemDetail(receiver, ownedItem), null);
    assert.equal(await getItemFormData(receiver, contributedItem), null);
    await client.query('UPDATE "user" SET email_verified=true WHERE uuid=$1', [receiver]);
    const insertClient = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query('SELECT uuid FROM library WHERE uuid=$1 FOR UPDATE', [libraryId]);
      await insertClient.query("BEGIN");
      await insertClient.query("SET LOCAL lock_timeout = '1s'");
      let insertionBlocked = false;
      try {
        await insertClient.query('INSERT INTO item ("ownerUuid", "libraryUuid", description, year) VALUES ($1, $2, $3, $4)', [receiver, libraryId, "Item concorrente temporário", 2026]);
      } catch (error) { insertionBlocked = (error as { code?: string }).code === "55P03"; }
      assert.ok(insertionBlocked, "A inclusão concorrente deve aguardar o bloqueio da biblioteca.");
    } finally {
      await insertClient.query("ROLLBACK");
      insertClient.release();
      await client.query("ROLLBACK");
    }
    // Revogação segura: uma gravação que tenta bloquear a mesma biblioteca
    // aguarda e verifica o acesso novamente depois do commit da revogação.
    const waitingClient = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query('SELECT uuid FROM library WHERE uuid=$1 FOR UPDATE', [libraryId]);
      await waitingClient.query("BEGIN");
      await waitingClient.query("SET LOCAL lock_timeout = '5s'");
      let obtained = false;
      const lock = waitingClient.query('SELECT uuid FROM library WHERE uuid=$1 FOR UPDATE', [libraryId]).then(() => { obtained = true; });
      await new Promise((resolve) => setTimeout(resolve, 150));
      assert.equal(obtained, false, "O bloqueio concorrente não aguardou a revogação.");
      await client.query('UPDATE library_share SET "deletedAt"=now() WHERE "libraryUuid"=$1', [libraryId]);
      await client.query("COMMIT");
      await lock;
      const lockedDb = drizzle({ client: waitingClient });
      const stillAllowed = await lockedDb.select({ id: library.uuid }).from(library)
        .where(and(eq(library.uuid, libraryId), accessibleLibrary(library.uuid, receiver)));
      assert.equal(stillAllowed.length, 0, "O acesso não pode sobreviver à revogação.");
    } finally {
      await waitingClient.query("ROLLBACK");
      waitingClient.release();
    }
    assert.ok(!(await getLibraries(receiver)).some((entry) => entry.id === libraryId));
    assert.equal((await getItemList(receiver, { biblioteca: libraryId })).result.total, 0);
    assert.equal(await getItemDetail(receiver, ownedItem), null);
    assert.equal(await getItemFormData(receiver, contributedItem), null);
    console.log("Acesso, formulário de edição, filtros, paginação, concorrência e revogação: OK.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    if (created) {
      await client.query("BEGIN");
      try {
        const rows = await client.query('SELECT uuid FROM "user" WHERE uuid=ANY($1::uuid[]) AND name=$2 AND (email=\'bib022-access-\' || uuid::text || \'@example.invalid\' OR email=\'changed-\' || uuid::text || \'@example.invalid\') FOR UPDATE', [ids, "Teste BIB022 acesso"]);
        if (rows.rowCount !== ids.length) throw new Error("Identidade dos dados temporários não corresponde; limpeza interrompida.");
        await client.query('DELETE FROM item_authors WHERE "itemUuid"=$1 AND "authorUuid"=$2', [ownedItem, authorId]);
        await client.query('DELETE FROM author WHERE uuid=$1 AND "ownerUuid"=$2', [authorId, owner]);
        await client.query('DELETE FROM item WHERE uuid=ANY($1::uuid[]) AND "libraryUuid"=$2', [[ownedItem, contributedItem], libraryId]);
        const libraryIds = [libraryId, defaultLibrary, emptyLibrary, placeLibrary, leavingLibrary];
        await client.query('DELETE FROM library_share WHERE "libraryUuid"=ANY($1::uuid[])', [libraryIds]);
        await client.query('DELETE FROM place WHERE uuid=$1 AND "libraryUuid"=$2', [placeId, placeLibrary]);
        await client.query('DELETE FROM library WHERE uuid=ANY($1::uuid[]) AND "ownerUuid"=$2', [libraryIds, owner]);
        await client.query('DELETE FROM library WHERE "ownerUuid"=$1 AND "isDefault" AND name=$2', [outsider, "Biblioteca de Teste BIB022 acesso"]);
        await client.query('DELETE FROM session WHERE "userId"=ANY($1::uuid[])', [ids]);
        await client.query('DELETE FROM "user" WHERE uuid=ANY($1::uuid[]) AND name=$2', [ids, "Teste BIB022 acesso"]);
        await client.query("COMMIT");
        console.log("Dados temporários removidos.");
      } catch (error) { await client.query("ROLLBACK"); throw error; }
    }
    client.release(); await pool.end();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
