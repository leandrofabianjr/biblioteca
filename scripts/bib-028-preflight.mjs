// Somente leitura. Executar antes do corte com o destino confirmado.
import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";

nextEnv.loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não configurada.");
const sql = neon(process.env.DATABASE_URL);
const [identity, counts, permissions] = await sql.transaction([
  sql.query(`SELECT current_database() AS database, current_user AS role,
    to_regclass('public.library') IS NOT NULL AS has_library,
    to_regclass('public.place') IS NOT NULL AS has_place,
    to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS has_migration_history,
    EXISTS (SELECT 1 FROM pg_proc WHERE proname='uuid_generate_v4' AND pg_get_function_identity_arguments(oid)='') AS has_uuid_generator`),
  sql.query(`SELECT
    (SELECT count(*)::int FROM "user") AS users,
    (SELECT count(*)::int FROM item) AS items,
    (SELECT count(*)::int FROM item i LEFT JOIN "user" u ON u.uuid=i."ownerUuid" WHERE i."ownerUuid" IS NULL OR u.uuid IS NULL OR u."deletedAt" IS NOT NULL) AS items_without_valid_owner,
    (SELECT count(*)::int FROM location) AS locations,
    (SELECT count(*)::int FROM location l LEFT JOIN "user" u ON u.uuid=l."ownerUuid" WHERE l."ownerUuid" IS NULL OR u.uuid IS NULL) AS locations_without_valid_owner`),
  sql.query(`SELECT has_schema_privilege(current_user,'public','CREATE') AS can_create_in_public,
    has_database_privilege(current_user,current_database(),'CREATE') AS can_create_schema,
    (SELECT pg_has_role(current_user,c.relowner,'USAGE') FROM pg_class c WHERE c.oid='public.item'::regclass) AS owns_item,
    NOT EXISTS (SELECT 1 FROM (VALUES ('public.item'), ('public.location'), ('public.item_authors'), ('public.item_genres')) AS t(name)
      CROSS JOIN (VALUES ('SELECT'),('INSERT'),('UPDATE'),('DELETE')) AS v(privilege)
      WHERE NOT has_table_privilege(current_user,t.name,v.privilege)) AS can_modify_existing_tables`),
], { isolationLevel: "RepeatableRead", readOnly: true });
console.log(JSON.stringify({ identity: identity[0], counts: counts[0], permissions: permissions[0] }, null, 2));
const i = identity[0], c = counts[0], p = permissions[0];
if (i.has_library || i.has_place || i.has_migration_history || !i.has_uuid_generator || c.items_without_valid_owner || c.locations_without_valid_owner || Object.values(p).some((value) => !value)) process.exitCode = 1;
