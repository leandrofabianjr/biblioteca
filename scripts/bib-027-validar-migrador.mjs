import nextEnv from "@next/env";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { sql } from "drizzle-orm";

nextEnv.loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL nao configurada.");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle({ client: pool });
const rollbackMarker = new Error("ROLLBACK_TESTE_BIB027");
try {
  const before = await pool.query(`SELECT current_database() AS database,
    to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS has_history,
    to_regclass('public.library') IS NOT NULL AS has_library`);
  if (before.rows[0].database !== "neondb" || before.rows[0].has_history || before.rows[0].has_library) {
    throw new Error("O destino nao corresponde ao estado de desenvolvimento inspecionado.");
  }
  try {
    await db.transaction(async (tx) => {
      // PgDialect.migrate usa session.transaction; dentro do teste ela precisa
      // ser um savepoint, para que o rollback externo reverta tambem o historico.
      const session = Object.create(tx.session);
      session.transaction = (callback) => tx.transaction(callback);
      await tx.dialect.migrate(readMigrationFiles({ migrationsFolder: "./drizzle/migrations" }), session, {});
      const result = await tx.execute(sql`SELECT
        (SELECT count(*)::int FROM drizzle.__drizzle_migrations) AS migrations,
        (SELECT count(*)::int FROM item WHERE "libraryUuid" IS NULL) AS items_without_library`);
      if (result.rows[0].migrations !== 4 || result.rows[0].items_without_library !== 0) {
        throw new Error("O migrador nao registrou as etapas ou deixou item sem biblioteca.");
      }
      console.log(JSON.stringify({ migrations: result.rows[0].migrations, itemsWithoutLibrary: result.rows[0].items_without_library, transaction: "sera revertida" }));
      throw rollbackMarker;
    });
  } catch (error) {
    if (error !== rollbackMarker) throw error;
  }
  let mismatchRejected = false;
  try {
    await db.transaction(async (tx) => {
      await tx.execute(sql`UPDATE author SET "deletedAt" = NULL WHERE uuid = '9465dde0-ad80-419d-a962-38b0af33e3be'`);
      const session = Object.create(tx.session);
      session.transaction = (callback) => tx.transaction(callback);
      await tx.dialect.migrate(readMigrationFiles({ migrationsFolder: "./drizzle/migrations" }), session, {});
    });
  } catch (error) {
    for (let cause = error; cause; cause = cause.cause) {
      if (cause.code === "P0001" && cause.message.includes("Cadastro de autor esperado")) mismatchRejected = true;
    }
  }
  if (!mismatchRejected) throw new Error("O migrador nao rejeitou a divergencia esperada.");
  const after = await pool.query(`SELECT to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS has_history,
    to_regclass('public.library') IS NOT NULL AS has_library,
    (SELECT "deletedAt" IS NOT NULL FROM author WHERE uuid = '9465dde0-ad80-419d-a962-38b0af33e3be') AS author_preserved`);
  if (after.rows[0].has_history || after.rows[0].has_library || !after.rows[0].author_preserved) throw new Error("O rollback nao preservou o estado anterior.");
  console.log("Rollback confirmado: historico e biblioteca nao persistiram; divergencia rejeitada.");
} finally {
  await pool.end();
}
