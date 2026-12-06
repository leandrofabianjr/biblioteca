// Diagnóstico somente de leitura para revisão antes do corte. Não remove dados.
import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";
import { buildReport } from "./bib-018-relatorio.mjs";

nextEnv.loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não configurada.");
const sql = neon(process.env.DATABASE_URL);
const expected = [
  { type: "author", id: "9465dde0-ad80-419d-a962-38b0af33e3be", count: 13, hash: "17f921aa0a0a4099d62ad7e685164c43" },
  { type: "genre", id: "788ee237-df7f-447d-bc7c-31d106c58766", count: 43, hash: "6f60e2ac8dff929190325f495c75ad67" },
  { type: "genre", id: "f72ff024-2803-4f18-8248-b5ee0515f165", count: 1, hash: "b493959b0d7b450bf6f842f30c9cb7a9" },
  { type: "genre", id: "57559232-3036-4e78-894b-60a8d33e76fa", count: 3, hash: "cf82bc539caebee9068acd326e0b4c29" },
];
const authorIds = expected.filter((entry) => entry.type === "author").map((entry) => entry.id);
const genreIds = expected.filter((entry) => entry.type === "genre").map((entry) => entry.id);

const [identity, records, links, signatures, crossOwner] = await sql.transaction([
  sql.query("SELECT current_database() AS database, current_user AS role"),
  sql.query(`SELECT 'author' AS type, uuid AS id, "deletedAt" IS NOT NULL AS deleted FROM author WHERE uuid = ANY($1::uuid[])
    UNION ALL SELECT 'genre', uuid, "deletedAt" IS NOT NULL FROM genre WHERE uuid = ANY($2::uuid[])`, [authorIds, genreIds]),
  sql.query(`SELECT 'author' AS type, a.uuid AS id, ia."itemUuid" AS item_id FROM item_authors ia JOIN author a ON a.uuid=ia."authorUuid" WHERE a."deletedAt" IS NOT NULL OR a.uuid=ANY($1::uuid[])
    UNION ALL SELECT 'genre', g.uuid, ig."itemUuid" FROM item_genres ig JOIN genre g ON g.uuid=ig."genreUuid" WHERE g."deletedAt" IS NOT NULL OR g.uuid=ANY($2::uuid[])
    UNION ALL SELECT 'publisher', p.uuid, ip."itemUuid" FROM item_publishers ip JOIN publisher p ON p.uuid=ip."publisherUuid" WHERE p."deletedAt" IS NOT NULL
    ORDER BY type, id, item_id`, [authorIds, genreIds]),
  sql.query(`SELECT 'author' AS type, "authorUuid" AS id, count(*)::int AS total, md5(string_agg("itemUuid"::text, ',' ORDER BY "itemUuid"::text)) AS hash FROM item_authors WHERE "authorUuid"=ANY($1::uuid[]) GROUP BY "authorUuid"
    UNION ALL SELECT 'genre', "genreUuid", count(*)::int, md5(string_agg("itemUuid"::text, ',' ORDER BY "itemUuid"::text)) FROM item_genres WHERE "genreUuid"=ANY($2::uuid[]) GROUP BY "genreUuid"`, [authorIds, genreIds]),
  sql.query(`SELECT 'author' AS type, a.uuid AS id, i.uuid AS item_id FROM item_authors ia JOIN author a ON a.uuid=ia."authorUuid" JOIN item i ON i.uuid=ia."itemUuid" WHERE a."deletedAt" IS NULL AND a."ownerUuid" IS DISTINCT FROM i."ownerUuid"
    UNION ALL SELECT 'genre', g.uuid, i.uuid FROM item_genres ig JOIN genre g ON g.uuid=ig."genreUuid" JOIN item i ON i.uuid=ig."itemUuid" WHERE g."deletedAt" IS NULL AND g."ownerUuid" IS DISTINCT FROM i."ownerUuid"
    UNION ALL SELECT 'publisher', p.uuid, i.uuid FROM item_publishers ip JOIN publisher p ON p.uuid=ip."publisherUuid" JOIN item i ON i.uuid=ip."itemUuid" WHERE p."deletedAt" IS NULL AND p."ownerUuid" IS DISTINCT FROM i."ownerUuid"
    ORDER BY type, id, item_id`),
], { isolationLevel: "RepeatableRead", readOnly: true });

// A assinatura ordenada coincide com a verificação da migração; MD5 serve
// somente para detectar divergências, não como garantia criptográfica.
const { targets, additional } = buildReport(expected, records, links, signatures);
console.log(JSON.stringify({ database: identity[0].database, role: identity[0].role, targets, additional, cross_owner: crossOwner, note: "Lista vínculos dos alvos, outros vínculos com cadastros excluídos e autoria distinta para revisão. Após a migração, autoria distinta também pode representar vínculos globais válidos. A ausência dos alvos não comprova quais pares foram removidos. Não executar exclusões adicionais automaticamente." }, null, 2));
if (targets.some((entry) => !entry.matches) || additional.length || crossOwner.length) process.exitCode = 1;
