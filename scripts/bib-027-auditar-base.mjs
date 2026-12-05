import { readFile } from "node:fs/promises";
import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";

nextEnv.loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL nao configurada.");
const snapshot = JSON.parse(await readFile("drizzle/migrations/meta/0000_snapshot.json", "utf8"));
const tables = Object.values(snapshot.tables);
const names = tables.map((table) => table.name);
const sql = neon(process.env.DATABASE_URL);

const [columns, constraints, indexes, triggers, special] = await Promise.all([
  sql.query(`SELECT table_name, column_name, data_type, character_maximum_length, is_nullable, column_default
    FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ANY($1::text[])`, [names]),
  sql.query(`SELECT c.relname AS table_name, con.conname AS name, con.contype AS kind,
      target.relname AS target_table, con.confdeltype AS delete_action, con.confupdtype AS update_action,
      ARRAY(SELECT a.attname::text FROM unnest(con.conkey) WITH ORDINALITY AS k(attnum, ord)
        JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = k.attnum ORDER BY k.ord) AS source_columns,
      ARRAY(SELECT a.attname::text FROM unnest(con.confkey) WITH ORDINALITY AS k(attnum, ord)
        JOIN pg_attribute a ON a.attrelid = con.confrelid AND a.attnum = k.attnum ORDER BY k.ord) AS target_columns
    FROM pg_constraint con JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    LEFT JOIN pg_class target ON target.oid = con.confrelid
    WHERE n.nspname = 'public' AND c.relname = ANY($1::text[])`, [names]),
  sql.query(`SELECT c.relname AS table_name, idx.relname AS name, i.indisunique AS is_unique,
      am.amname AS method,
      ARRAY(SELECT pg_get_indexdef(i.indexrelid, k, true) FROM generate_series(1, i.indnkeyatts) AS k ORDER BY k) AS columns
    FROM pg_index i JOIN pg_class c ON c.oid = i.indrelid
    JOIN pg_class idx ON idx.oid = i.indexrelid JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_am am ON am.oid = idx.relam
    WHERE n.nspname = 'public' AND c.relname = ANY($1::text[])`, [names]),
  sql.query(`SELECT c.relname AS table_name, t.tgname AS name
    FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND NOT t.tgisinternal AND c.relname = ANY($1::text[])`, [names]),
  sql.query(`SELECT current_database() AS database, current_user AS role,
    to_regclass('public.library') IS NOT NULL AS has_library,
    to_regclass('public.place') IS NOT NULL AS has_place,
    to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS has_history`),
]);

const errors = [];
function expectedType(type) {
  const varchar = /^varchar(?:\((\d+)\))?$/.exec(type);
  if (varchar) return ["character varying", varchar[1] ? Number(varchar[1]) : null];
  return [type === "timestamp" ? "timestamp without time zone" : type, null];
}
function normalizedDefault(value) {
  if (value === undefined || value === null) return null;
  return String(value).replace(/::boolean$/, "").toLowerCase();
}
const sameColumns = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const action = { a: "no action", r: "restrict", c: "cascade", n: "set null", d: "set default" };
for (const table of tables) {
  const actual = columns.filter((column) => column.table_name === table.name);
  const expectedColumns = Object.values(table.columns);
  if (actual.length !== expectedColumns.length) errors.push(`${table.name}: quantidade de colunas divergente`);
  for (const expected of expectedColumns) {
    const column = actual.find((entry) => entry.column_name === expected.name);
    if (!column) { errors.push(`${table.name}.${expected.name}: coluna ausente`); continue; }
    const [type, length] = expectedType(expected.type);
    if (column.data_type !== type || column.character_maximum_length !== length ||
        (column.is_nullable === "NO") !== expected.notNull ||
        normalizedDefault(column.column_default) !== normalizedDefault(expected.default)) {
      errors.push(`${table.name}.${expected.name}: tipo, nulabilidade ou default divergente`);
    }
  }
  for (const expected of Object.values(table.foreignKeys)) {
    const constraint = constraints.find((entry) => entry.table_name === table.name && entry.name === expected.name && entry.kind === "f");
    if (!constraint || constraint.target_table !== expected.tableTo ||
        !sameColumns(constraint.source_columns, expected.columnsFrom) ||
        !sameColumns(constraint.target_columns, expected.columnsTo) ||
        action[constraint.delete_action] !== expected.onDelete || action[constraint.update_action] !== expected.onUpdate) {
      errors.push(`${table.name}: chave estrangeira ${expected.name} ausente ou divergente`);
    }
  }
  for (const expected of Object.values(table.indexes)) {
    const index = indexes.find((entry) => entry.table_name === table.name && entry.name === expected.name);
    const expectedIndexColumns = expected.columns.map((column) => column.expression);
    if (!index || index.is_unique !== expected.isUnique || index.method !== expected.method ||
        !sameColumns(index.columns.map((column) => column.replace(/^"|"$/g, "")), expectedIndexColumns)) {
      errors.push(`${table.name}: indice ${expected.name} ausente ou divergente`);
    }
  }
  const primaryColumns = Object.values(table.columns).filter((column) => column.primaryKey).map((column) => column.name);
  const compositePrimary = Object.values(table.compositePrimaryKeys).flatMap((key) => key.columns);
  const expectedPrimary = primaryColumns.length ? primaryColumns : compositePrimary;
  const actualPrimary = constraints.find((entry) => entry.table_name === table.name && entry.kind === "p");
  if ((expectedPrimary.length && (!actualPrimary || !sameColumns(actualPrimary.source_columns, expectedPrimary))) ||
      (!expectedPrimary.length && actualPrimary)) {
    errors.push(`${table.name}: chave primaria ausente ou divergente`);
  }
  for (const expected of Object.values(table.uniqueConstraints)) {
    const unique = constraints.find((entry) => entry.table_name === table.name && entry.name === expected.name && entry.kind === "u");
    if (!unique || !sameColumns(unique.source_columns, expected.columns)) errors.push(`${table.name}: restricao unica ${expected.name} ausente ou divergente`);
  }
}
if (triggers.length) errors.push(`Triggers de usuario exigem revisao: ${triggers.map((entry) => `${entry.table_name}.${entry.name}`).join(", ")}`);
if (special[0].has_library || special[0].has_place || special[0].has_history) errors.push("Tabelas novas ou historico Drizzle ja existem; revisar destino.");
console.log(JSON.stringify({ database: special[0].database, role: special[0].role, tables_checked: tables.length, differences: errors }, null, 2));
if (errors.length) process.exitCode = 1;
