import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { Pool } from "@neondatabase/serverless";
import type { ItemFormValues } from "../src/dto/item-form";

async function main() {
  loadEnvConfig(process.cwd());
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não configurada.");
  const { saveItemFor } = await import("../src/lib/item-save");
  const { removeItemFor } = await import("../src/lib/item-remove");
  const { getItemDetail } = await import("../src/lib/item-detail");
  const { getDashboardTotals } = await import("../src/lib/dashboard");
  const { getItemFormData } = await import("../src/lib/item-form-data");
  const { getItemList } = await import("../src/lib/item-list");
  const { isAdministrator } = await import("../src/lib/administrator");
  const { createRelationFor, updateRelationFor, removeRelationFor } = await import("../src/lib/relation-write");
  const { savePlaceFor, removePlaceFor } = await import("../src/lib/place-write");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  const owner = randomUUID(), participant = randomUUID(), outsider = randomUUID();
  const sharedLibrary = randomUUID(), ownLibrary = randomUUID(), privateLibrary = randomUUID();
  const sharedPlace = randomUUID(), ownPlace = randomUUID(), forbiddenPlace = randomUUID();
  const authorId = randomUUID(), genreId = randomUUID(), publisherId = randomUUID();
  const createdRelations: { type: "author" | "genre" | "publisher"; id: string }[] = [];
  const createdPlaces: string[] = [];
  const users = [owner, participant, outsider];
  let created = false;
  try {
    await client.query("BEGIN");
    for (const id of users) await client.query('INSERT INTO "user" (uuid, name, email, email_verified) VALUES ($1, $2, $3, true)', [id, "Teste BIB023", `bib023-${id}@example.invalid`]);
    await client.query('INSERT INTO special_user ("userUuid", type) VALUES ($1, $2)', [owner, "ADM"]);
    await client.query('INSERT INTO author (uuid, "ownerUuid", name) VALUES ($1, $2, $3)', [authorId, owner, "Autor global BIB023"]);
    await client.query('INSERT INTO genre (uuid, "ownerUuid", description) VALUES ($1, $2, $3)', [genreId, owner, "Gênero global BIB023"]);
    await client.query('INSERT INTO publisher (uuid, "ownerUuid", name) VALUES ($1, $2, $3)', [publisherId, owner, "Editora global BIB023"]);
    await client.query('INSERT INTO library (uuid, "ownerUuid", name) VALUES ($1, $2, $3), ($4, $5, $6), ($7, $8, $9)', [sharedLibrary, owner, "Compartilhada temporária", ownLibrary, participant, "Própria temporária", privateLibrary, outsider, "Privada temporária"]);
    await client.query('INSERT INTO library_share ("libraryUuid", email) VALUES ($1, $2)', [sharedLibrary, `bib023-${participant}@example.invalid`]);
    await client.query('INSERT INTO place (uuid, "libraryUuid", description) VALUES ($1, $2, $3), ($4, $5, $6)', [sharedPlace, sharedLibrary, "Local compartilhado", ownPlace, ownLibrary, "Local privado"]);
    await client.query("COMMIT"); created = true;
    assert.equal(await isAdministrator(owner), true);
    assert.equal(await isAdministrator(participant), false);
    await assert.rejects(savePlaceFor(participant, { libraryId: sharedLibrary, description: "Proibido", parentId: null }));
    const parent = await savePlaceFor(owner, { libraryId: sharedLibrary, description: "Estante temporária", parentId: null });
    createdPlaces.push(parent.id);
    const child = await savePlaceFor(owner, { libraryId: sharedLibrary, description: "Prateleira temporária", parentId: parent.id });
    createdPlaces.push(child.id);
    await assert.rejects(savePlaceFor(owner, { libraryId: sharedLibrary, description: "Ciclo", parentId: child.id }, parent.id));
    await assert.rejects(savePlaceFor(owner, { libraryId: sharedLibrary, description: "Pai de outra biblioteca", parentId: ownPlace }));
    assert.equal((await removePlaceFor(owner, sharedLibrary, parent.id)).success, false);
    await assert.rejects(removePlaceFor(participant, sharedLibrary, child.id));
    assert.equal((await removePlaceFor(owner, sharedLibrary, child.id)).success, true);
    assert.equal((await removePlaceFor(owner, sharedLibrary, parent.id)).success, true);
    const raceParent = await savePlaceFor(owner, { libraryId: sharedLibrary, description: "Estante concorrente", parentId: null });
    createdPlaces.push(raceParent.id);
    await client.query("BEGIN");
    await client.query('SELECT uuid FROM library WHERE uuid=$1 FOR UPDATE', [sharedLibrary]);
    const concurrentChild = savePlaceFor(owner, { libraryId: sharedLibrary, description: "Filho concorrente", parentId: raceParent.id })
      .then((value) => ({ ok: true as const, value }), () => ({ ok: false as const }));
    const concurrentRemoval = removePlaceFor(owner, sharedLibrary, raceParent.id)
      .then((value) => ({ ok: true as const, value }), () => ({ ok: false as const }));
    await new Promise((resolve) => setTimeout(resolve, 200));
    await client.query("COMMIT");
    const [childResult, removeResult] = await Promise.all([concurrentChild, concurrentRemoval]);
    if (childResult.ok) createdPlaces.push(childResult.value.id);
    assert.ok(removeResult.ok);
    assert.ok(!(childResult.ok && removeResult.value.success), "Não pode haver filho ativo em local removido.");
    const options = await getItemFormData(participant);
    assert.ok(options?.authors.some((entry) => entry.id === authorId));
    assert.ok(options?.genres.some((entry) => entry.id === genreId));
    assert.ok(options?.publishers.some((entry) => entry.id === publisherId));
    const payload: ItemFormValues = { libraryUuid: sharedLibrary, description: "Item temporário BIB023", year: 2020, locationUuid: sharedPlace, authorIds: [authorId], genreIds: [genreId], publisherIds: [publisherId], isbn: null, coverUrl: null, subtitle: null, synopsis: null, language: null, pageCount: null, googleBooksVolumeId: null, newRelations: [] };
    const saved = await saveItemFor(participant, payload);
    const [record] = (await client.query('SELECT "ownerUuid", "libraryUuid", "locationUuid" FROM item WHERE uuid=$1', [saved.uuid])).rows;
    assert.equal(record.ownerUuid, participant); assert.equal(record.libraryUuid, sharedLibrary); assert.equal(record.locationUuid, null);
    const initialHistory = await client.query('SELECT "placeUuid", "startedAt" IS NOT NULL AS dated FROM item_place WHERE "itemUuid"=$1 AND "endedAt" IS NULL', [saved.uuid]);
    assert.deepEqual(initialHistory.rows[0], { placeUuid: sharedPlace, dated: true });
    assert.equal((await getItemDetail(owner, saved.uuid))?.location, "Local compartilhado");
    assert.deepEqual((await getItemDetail(owner, saved.uuid))?.authors, ["Autor global BIB023"]);
    assert.equal((await getItemList(owner, { author: authorId, genre: genreId, publisher: publisherId })).result.total, 1);
    assert.deepEqual((await getItemFormData(participant, saved.uuid))?.defaults.authorIds, [authorId]);
    for (const [type, id] of [["author", authorId], ["genre", genreId], ["publisher", publisherId]] as const) {
      await assert.rejects(updateRelationFor(participant, type, id, { label: "Alteração proibida" }), /Não autorizado/);
      await assert.rejects(removeRelationFor(participant, type, id), /Não autorizado/);
      assert.equal((await removeRelationFor(owner, type, id)).success, false, "Cadastro vinculado não pode ser removido.");
      await updateRelationFor(owner, type, id, { label: `Editado ${type} BIB023` });
      const createdRelation = await createRelationFor(participant, type, { label: `Criado ${type} BIB023` });
      createdRelations.push({ type, id: createdRelation.id });
      await assert.rejects(updateRelationFor(participant, type, createdRelation.id, { label: "Alteração proibida" }), /Não autorizado/);
      await updateRelationFor(owner, type, createdRelation.id, { label: `Editado novo ${type} BIB023` });
      assert.equal((await removeRelationFor(owner, type, createdRelation.id)).success, true);
    }
    assert.equal((await getDashboardTotals(owner)).items, 1);
    assert.equal((await getDashboardTotals(participant)).items, 1);
    assert.equal((await getDashboardTotals(outsider)).items, 0);
    await assert.rejects(saveItemFor(participant, { ...payload, libraryUuid: privateLibrary }));
    await assert.rejects(saveItemFor(participant, { ...payload, locationUuid: ownPlace }));
    await assert.rejects(saveItemFor(participant, { ...payload, libraryUuid: ownLibrary }, saved.uuid));
    await assert.rejects(saveItemFor(owner, payload, saved.uuid));
    await assert.rejects(saveItemFor(participant, { ...payload, locationUuid: forbiddenPlace, newRelations: [{ id: forbiddenPlace, type: "location", label: "Local proibido" }] }));
    assert.equal((await client.query('SELECT count(*)::int AS total FROM place WHERE uuid=$1', [forbiddenPlace])).rows[0].total, 0);
    await saveItemFor(participant, { ...payload, locationUuid: null }, saved.uuid);
    const ended = await client.query('SELECT "endedAt" IS NOT NULL AS ended FROM item_place WHERE "itemUuid"=$1', [saved.uuid]);
    assert.equal(ended.rows[0].ended, true);
    await saveItemFor(participant, payload, saved.uuid);
    const history = await client.query('SELECT count(*)::int AS total, count(*) FILTER (WHERE "endedAt" IS NULL)::int AS active FROM item_place WHERE "itemUuid"=$1', [saved.uuid]);
    assert.deepEqual(history.rows[0], { total: 2, active: 1 });
    const detailHistory = (await getItemDetail(owner, saved.uuid))?.locationHistory ?? [];
    assert.equal(detailHistory.length, 2);
    assert.equal(detailHistory.filter((entry) => entry.endedAt === null).length, 1);
    assert.ok(detailHistory.every((entry) => entry.location === "Local compartilhado" && entry.startedAt !== null));
    await client.query('UPDATE item_place SET "startedAt"=NULL WHERE "itemUuid"=$1 AND "endedAt" IS NOT NULL', [saved.uuid]);
    assert.ok((await getItemDetail(participant, saved.uuid))?.locationHistory.some((entry) => entry.startedAt === null && entry.endedAt !== null));
    assert.equal(await getItemDetail(outsider, saved.uuid), null);
    // A gravação aguarda a linha da biblioteca e revalida após a revogação.
    await client.query("BEGIN");
    await client.query('SELECT uuid FROM library WHERE uuid=$1 FOR UPDATE', [sharedLibrary]);
    let finished = false;
    const pendingSave = saveItemFor(participant, { ...payload, description: "Alteração concorrente" }, saved.uuid)
      .then(() => { finished = true; return true; }, () => { finished = true; return false; });
    let createFinished = false;
    const pendingCreate = saveItemFor(participant, { ...payload, description: "Cadastro concorrente" })
      .then(() => { createFinished = true; return true; }, () => { createFinished = true; return false; });
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.equal(finished, false, "A gravação deveria aguardar a biblioteca bloqueada.");
    assert.equal(createFinished, false, "O cadastro deveria aguardar a biblioteca bloqueada.");
    await client.query('UPDATE library_share SET "deletedAt"=now() WHERE "libraryUuid"=$1', [sharedLibrary]);
    await client.query("COMMIT");
    assert.equal(await pendingSave, false, "A gravação não pode prosseguir após revogação.");
    assert.equal(await pendingCreate, false, "O cadastro não pode prosseguir após revogação.");
    assert.equal((await client.query('SELECT description FROM item WHERE uuid=$1', [saved.uuid])).rows[0].description, payload.description);
    await assert.rejects(saveItemFor(participant, payload, saved.uuid));
    await assert.rejects(removeItemFor(participant, saved.uuid));
    await assert.rejects(removeItemFor(owner, saved.uuid));
    assert.equal(await getItemDetail(participant, saved.uuid), null);
    assert.equal((await getDashboardTotals(participant)).items, 0);
    assert.ok(await getItemDetail(owner, saved.uuid));
    await client.query('UPDATE library_share SET "deletedAt"=NULL WHERE "libraryUuid"=$1', [sharedLibrary]);
    await removeItemFor(participant, saved.uuid);
    assert.equal(await getItemDetail(owner, saved.uuid), null);
    assert.equal((await getDashboardTotals(owner)).items, 0);
    const removed = await client.query('SELECT i."deletedAt" IS NOT NULL AS deleted, p."endedAt" IS NULL AS location_retained FROM item i JOIN item_place p ON p."itemUuid"=i.uuid AND p."endedAt" IS NULL WHERE i.uuid=$1', [saved.uuid]);
    assert.deepEqual(removed.rows[0], { deleted: true, location_retained: true });
    assert.equal((await removePlaceFor(owner, sharedLibrary, sharedPlace)).success, false);
    const allocationPlace = await savePlaceFor(owner, { libraryId: sharedLibrary, description: "Local de alocação concorrente", parentId: null });
    createdPlaces.push(allocationPlace.id);
    await client.query("BEGIN");
    await client.query('SELECT uuid FROM library WHERE uuid=$1 FOR UPDATE', [sharedLibrary]);
    const concurrentItem = saveItemFor(participant, { ...payload, description: "Alocação concorrente", locationUuid: allocationPlace.id })
      .then((value) => ({ ok: true as const, value }), () => ({ ok: false as const }));
    const removeAllocation = removePlaceFor(owner, sharedLibrary, allocationPlace.id)
      .then((value) => ({ ok: true as const, value }), () => ({ ok: false as const }));
    await new Promise((resolve) => setTimeout(resolve, 200));
    await client.query("COMMIT");
    const [itemResult, removeAllocationResult] = await Promise.all([concurrentItem, removeAllocation]);
    assert.ok(removeAllocationResult.ok);
    assert.ok(!(itemResult.ok && removeAllocationResult.value.success), "Item não pode ser alocado em local removido.");
    console.log("Biblioteca compartilhada, autorização, local, histórico e revogação: OK.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    if (created) {
      await client.query("BEGIN");
      try {
        const verified = await client.query('SELECT uuid FROM "user" WHERE uuid=ANY($1::uuid[]) AND name=$2 AND email=\'bib023-\' || uuid::text || \'@example.invalid\' FOR UPDATE', [users, "Teste BIB023"]);
        if (verified.rowCount !== users.length) throw new Error("Identidade dos dados temporários não corresponde.");
        await client.query('DELETE FROM item_place WHERE "itemUuid" IN (SELECT uuid FROM item WHERE "ownerUuid"=ANY($1::uuid[]))', [users]);
        for (const table of ["item_authors", "item_genres", "item_publishers"]) await client.query(`DELETE FROM ${table} WHERE "itemUuid" IN (SELECT uuid FROM item WHERE "ownerUuid"=ANY($1::uuid[]))`, [users]);
        await client.query('DELETE FROM item WHERE "ownerUuid"=ANY($1::uuid[])', [users]);
        for (const relation of createdRelations) await client.query(`DELETE FROM ${relation.type} WHERE uuid=$1 AND "ownerUuid"=$2`, [relation.id, participant]);
        await client.query('DELETE FROM author WHERE uuid=$1 AND "ownerUuid"=$2', [authorId, owner]);
        await client.query('DELETE FROM genre WHERE uuid=$1 AND "ownerUuid"=$2', [genreId, owner]);
        await client.query('DELETE FROM publisher WHERE uuid=$1 AND "ownerUuid"=$2', [publisherId, owner]);
        await client.query('DELETE FROM special_user WHERE "userUuid"=$1 AND type=$2', [owner, "ADM"]);
        await client.query('UPDATE place SET "parentUuid"=NULL WHERE uuid=ANY($1::uuid[]) AND "libraryUuid"=$2', [createdPlaces, sharedLibrary]);
        await client.query('DELETE FROM place WHERE uuid=ANY($1::uuid[])', [[sharedPlace, ownPlace, forbiddenPlace, ...createdPlaces]]);
        await client.query('DELETE FROM location WHERE uuid=$1 AND "ownerUuid"=ANY($2::uuid[])', [forbiddenPlace, users]);
        await client.query('DELETE FROM library_share WHERE "libraryUuid"=ANY($1::uuid[])', [[sharedLibrary, ownLibrary, privateLibrary]]);
        await client.query('DELETE FROM library WHERE uuid=ANY($1::uuid[]) AND "ownerUuid"=ANY($2::uuid[])', [[sharedLibrary, ownLibrary, privateLibrary], users]);
        await client.query('DELETE FROM "user" WHERE uuid=ANY($1::uuid[]) AND name=$2', [users, "Teste BIB023"]);
        await client.query("COMMIT"); console.log("Dados temporários removidos.");
      } catch (error) { await client.query("ROLLBACK"); throw error; }
    }
    client.release(); await pool.end();
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
