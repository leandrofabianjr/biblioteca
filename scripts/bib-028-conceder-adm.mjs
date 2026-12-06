// Uso explícito: node scripts/bib-028-conceder-adm.mjs <email>
import nextEnv from "@next/env";
import { Pool } from "@neondatabase/serverless";

nextEnv.loadEnvConfig(process.cwd());
const email = process.argv[2]?.trim().toLowerCase();
if (!process.env.DATABASE_URL || !email || process.argv.length !== 3) throw new Error("Informe DATABASE_URL e exatamente um e-mail.");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  await client.query("BEGIN");
  const users = await client.query('SELECT uuid FROM "user" WHERE lower(btrim(email))=$1 AND "deletedAt" IS NULL FOR UPDATE', [email]);
  if (users.rowCount !== 1) throw new Error("O e-mail não corresponde a exatamente uma conta ativa; nenhuma alteração realizada.");
  const result = await client.query('INSERT INTO special_user ("userUuid",type) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING type', [users.rows[0].uuid, "ADM"]);
  await client.query("COMMIT");
  console.log(result.rowCount ? "Administrador cadastrado." : "A conta já é administradora.");
} catch (error) {
  await client.query("ROLLBACK");
  console.error(error instanceof Error ? error.message : "Não foi possível conceder a permissão.");
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
