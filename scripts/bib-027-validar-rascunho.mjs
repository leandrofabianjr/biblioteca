import nextEnv from "@next/env";
import { Pool } from "@neondatabase/serverless";
import { readMigrationFiles } from "drizzle-orm/migrator";

nextEnv.loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL nao configurada.");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
let began = false;
try {
  const before = await client.query(`
    SELECT current_database() AS database,
      to_regclass('public.library') AS library,
      to_regclass('public.place') AS place,
      to_regclass('drizzle.__drizzle_migrations') AS migration_history
  `);
  if (before.rows[0].database !== "neondb" || before.rows[0].library || before.rows[0].place || before.rows[0].migration_history) {
    throw new Error("A base nao corresponde ao estado de desenvolvimento inspecionado.");
  }
  await client.query("BEGIN");
  began = true;
  const migrations = readMigrationFiles({ migrationsFolder: "./drizzle/migrations" });
  if (migrations.length !== 4) throw new Error("Historico de migracoes inesperado.");
  const [conversion, removal] = migrations[2].sql;
  if (!conversion || !removal || migrations[2].sql.length !== 2) throw new Error("Formato inesperado da migracao de conversao.");
  for (const migration of migrations.slice(0, 2)) {
    for (const statement of migration.sql) await client.query(statement);
  }

  await client.query("SAVEPOINT missing_owner_test");
  await client.query('INSERT INTO item (description, year) VALUES ($1, $2)', ["Item temporario de verificacao", 2000]);
  let missingOwnerRejected = false;
  try {
    await client.query(conversion);
  } catch (error) {
    missingOwnerRejected = error.code === "P0001" && error.message.includes("Item sem proprietario valido");
  }
  await client.query("ROLLBACK TO SAVEPOINT missing_owner_test");
  if (!missingOwnerRejected) throw new Error("A conversao nao rejeitou item sem proprietario.");

  await client.query("SAVEPOINT missing_location_owner_test");
  await client.query('INSERT INTO location (description) VALUES ($1)', ["Localizacao temporaria de verificacao"]);
  let missingLocationOwnerRejected = false;
  try {
    await client.query(conversion);
  } catch (error) {
    missingLocationOwnerRejected = error.code === "P0001" && error.message.includes("Localizacao sem proprietario valido");
  }
  await client.query("ROLLBACK TO SAVEPOINT missing_location_owner_test");
  if (!missingLocationOwnerRejected) throw new Error("A conversao nao rejeitou localizacao sem proprietario.");

  for (const statement of migrations[2].sql) await client.query(statement);
  for (const statement of migrations[3].sql) await client.query(statement);

  await client.query("SAVEPOINT mandatory_library_test");
  let libraryRequired = false;
  try {
    await client.query('INSERT INTO item (description, year) VALUES ($1, $2)', ["Item temporario de verificacao", 2000]);
  } catch (error) {
    libraryRequired = error.code === "23502" && error.column === "libraryUuid";
  }
  await client.query("ROLLBACK TO SAVEPOINT mandatory_library_test");
  if (!libraryRequired) throw new Error("O banco permitiu item sem biblioteca apos a conversao.");
  await client.query("SAVEPOINT duplicate_place_test");
  let duplicateRejected = false;
  try {
    await client.query(`
      INSERT INTO item_place ("itemUuid", "placeUuid", "libraryUuid")
      SELECT "itemUuid", "placeUuid", "libraryUuid" FROM item_place LIMIT 1
    `);
  } catch (error) {
    duplicateRejected = error.code === "23505";
  }
  await client.query("ROLLBACK TO SAVEPOINT duplicate_place_test");
  if (!duplicateRejected) throw new Error("O banco permitiu dois locais atuais para o mesmo item.");

  await client.query("SAVEPOINT other_library_test");
  const otherPlace = await client.query(`
    WITH new_library AS (
      INSERT INTO library ("ownerUuid", name)
      SELECT "ownerUuid", 'Biblioteca temporaria de verificacao' FROM library LIMIT 1
      RETURNING uuid
    )
    INSERT INTO place ("libraryUuid", description)
    SELECT uuid, 'Local temporario de verificacao' FROM new_library
    RETURNING uuid, "libraryUuid"
  `);
  const sampleItem = await client.query('SELECT uuid FROM item WHERE "libraryUuid" <> $1 LIMIT 1', [otherPlace.rows[0].libraryUuid]);
  if (!sampleItem.rowCount) throw new Error("Nenhum item disponivel para testar a biblioteca diferente.");
  await client.query('DELETE FROM item_place WHERE "itemUuid" = $1', [sampleItem.rows[0].uuid]);
  let crossLibraryRejected = false;
  try {
    await client.query('INSERT INTO item_place ("itemUuid", "placeUuid", "libraryUuid") VALUES ($1, $2, $3)', [sampleItem.rows[0].uuid, otherPlace.rows[0].uuid, otherPlace.rows[0].libraryUuid]);
  } catch (error) {
    crossLibraryRejected = error.code === "23503";
  }
  await client.query("ROLLBACK TO SAVEPOINT other_library_test");
  if (!crossLibraryRejected) throw new Error("O banco permitiu local de outra biblioteca.");

  await client.query("SAVEPOINT changed_links_test");
  await client.query(`UPDATE author SET "deletedAt" = NULL WHERE uuid = '9465dde0-ad80-419d-a962-38b0af33e3be'`);
  let alteredSetRejected = false;
  try {
    await client.query(removal);
  } catch (error) {
    alteredSetRejected = error.code === "P0001";
  }
  await client.query("ROLLBACK TO SAVEPOINT changed_links_test");
  if (!alteredSetRejected) throw new Error("A verificacao nao rejeitou cadastro divergente.");

  // A conversao mantem um bloqueio em item ate o fim da transacao. Uma
  // gravacao concorrente nao deve passar pelo corte antes do commit/rollback.
  const concurrent = await pool.connect();
  let concurrentWriteBlocked = false;
  try {
    await concurrent.query("BEGIN");
    await concurrent.query("SET LOCAL lock_timeout = '1s'");
    try {
      await concurrent.query('UPDATE item SET "updatedAt" = "updatedAt" WHERE false');
    } catch (error) {
      concurrentWriteBlocked = error.code === "55P03";
    }
  } finally {
    await concurrent.query("ROLLBACK");
    concurrent.release();
  }
  if (!concurrentWriteBlocked) throw new Error("A conversao nao bloqueou a escrita concorrente em item.");
  const result = await client.query(`
    SELECT (SELECT count(*)::int FROM item) AS items,
      (SELECT count(*)::int FROM item WHERE "libraryUuid" IS NULL) AS items_without_library,
      (SELECT count(*)::int FROM location) AS old_locations,
      (SELECT count(*)::int FROM place) AS places,
      (SELECT count(*)::int FROM item_place WHERE "endedAt" IS NULL) AS current_places,
      (SELECT count(*)::int FROM item_authors WHERE "authorUuid" = '9465dde0-ad80-419d-a962-38b0af33e3be') AS removed_author_links,
      (SELECT count(*)::int FROM item_genres WHERE "genreUuid" IN ('788ee237-df7f-447d-bc7c-31d106c58766','f72ff024-2803-4f18-8248-b5ee0515f165','57559232-3036-4e78-894b-60a8d33e76fa')) AS removed_genre_links
  `);
  const totals = result.rows[0];
  if (totals.items_without_library !== 0 || totals.old_locations !== totals.places || totals.removed_author_links !== 0 || totals.removed_genre_links !== 0) {
    throw new Error("As verificacoes de integridade falharam.");
  }
  console.log(JSON.stringify({ verified: totals, missingOwnerRejected, missingLocationOwnerRejected, libraryRequired, duplicateRejected, crossLibraryRejected, alteredSetRejected, concurrentWriteBlocked, transaction: "sera revertida" }));
} finally {
  if (began) await client.query("ROLLBACK");
  client.release();
  await pool.end();
}
