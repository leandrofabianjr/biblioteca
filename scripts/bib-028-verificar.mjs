// Verificação agregada, somente de leitura, após a migração.
import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";

nextEnv.loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não configurada.");
const expected = process.argv.slice(2).map(Number);
if (expected.length !== 3 || expected.some((value) => !Number.isSafeInteger(value) || value < 0)) {
  throw new Error("Informe as quantidades anteriores de usuários, itens e localizações, nessa ordem.");
}
const sql = neon(process.env.DATABASE_URL);
const [result] = await sql.transaction([sql.query(`SELECT
  (SELECT count(*)::int FROM "user") AS users,
  (SELECT count(*)::int FROM item) AS items,
  (SELECT count(*)::int FROM location) AS locations,
  (SELECT count(*)::int FROM library) AS libraries,
  (SELECT count(*)::int FROM place) AS places,
  (SELECT count(*)::int FROM drizzle.__drizzle_migrations) AS migrations,
  (SELECT count(*)::int FROM special_user WHERE type='ADM') AS administrators,
  (SELECT count(*)::int FROM item_place WHERE "endedAt" IS NULL) AS current_location_links,
  (SELECT count(*)::int FROM item i JOIN place p ON p.uuid=i."locationUuid" AND p."libraryUuid"=i."libraryUuid" AND p."deletedAt" IS NULL) AS expected_location_links,
  (SELECT count(*)::int FROM item WHERE "libraryUuid" IS NULL) AS items_without_library,
  (SELECT count(*)::int FROM item i LEFT JOIN library l ON l.uuid=i."libraryUuid" AND l."ownerUuid"=i."ownerUuid" AND l."isDefault" AND l."deletedAt" IS NULL WHERE l.uuid IS NULL) AS items_wrong_library,
  (SELECT count(*)::int FROM "user" u LEFT JOIN library l ON l."ownerUuid"=u.uuid AND l."isDefault" AND l."deletedAt" IS NULL WHERE l.uuid IS NULL) AS users_without_default_library,
  (SELECT count(*)::int FROM location old LEFT JOIN place p ON p.uuid=old.uuid LEFT JOIN library l ON l.uuid=p."libraryUuid" AND l."ownerUuid"=old."ownerUuid" AND l."isDefault" WHERE p.uuid IS NULL OR l.uuid IS NULL OR p.description IS DISTINCT FROM old.description OR p."deletedAt" IS DISTINCT FROM old."deletedAt") AS unmatched_locations,
  (SELECT count(*)::int FROM item i JOIN place p ON p.uuid=i."locationUuid" AND p."libraryUuid"=i."libraryUuid" AND p."deletedAt" IS NULL LEFT JOIN item_place ip ON ip."itemUuid"=i.uuid AND ip."placeUuid"=p.uuid AND ip."libraryUuid"=i."libraryUuid" AND ip."endedAt" IS NULL WHERE ip.uuid IS NULL) AS missing_current_locations,
  (SELECT count(*)::int FROM item_place WHERE "startedAt" IS NOT NULL OR "endedAt" IS NOT NULL) AS unexpected_dated_history,
  (SELECT count(*)::int FROM item_authors WHERE "authorUuid"='9465dde0-ad80-419d-a962-38b0af33e3be'::uuid) AS remaining_author_links,
  (SELECT count(*)::int FROM item_genres WHERE "genreUuid" IN ('788ee237-df7f-447d-bc7c-31d106c58766'::uuid,'f72ff024-2803-4f18-8248-b5ee0515f165'::uuid,'57559232-3036-4e78-894b-60a8d33e76fa'::uuid)) AS remaining_genre_links`)], { isolationLevel: "RepeatableRead", readOnly: true });
const row = result[0];
const checks = {
  preserved_counts: row.users === expected[0] && row.items === expected[1] && row.locations === expected[2],
  converted_counts: row.libraries === row.users && row.places === row.locations && row.current_location_links === row.expected_location_links,
  migrations_registered: row.migrations === 4,
  no_integrity_differences: [row.items_without_library, row.items_wrong_library, row.users_without_default_library, row.unmatched_locations, row.missing_current_locations, row.unexpected_dated_history, row.remaining_author_links, row.remaining_genre_links].every((value) => value === 0),
};
console.log(JSON.stringify({ counts: row, checks }, null, 2));
if (Object.values(checks).some((value) => !value)) process.exitCode = 1;
