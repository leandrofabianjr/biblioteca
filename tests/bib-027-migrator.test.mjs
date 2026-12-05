import assert from "node:assert/strict";
import test from "node:test";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { PgDialect } from "drizzle-orm/pg-core";

test("o migrador processa baseline, estruturas, conversao e restricao em ordem", async () => {
  const migrations = readMigrationFiles({ migrationsFolder: "./drizzle/migrations" });
  assert.equal(migrations.length, 4);
  assert.match(migrations[0].sql.join("\n"), /SELECT 1;/);
  assert.doesNotMatch(migrations[0].sql.join("\n"), /CREATE\s+TABLE/i);
  assert.match(migrations[1].sql.join("\n"), /CREATE TABLE "library"/);
  assert.equal(migrations[2].sql.length, 2);
  assert.match(migrations[2].sql[0], /INSERT INTO library/);
  assert.match(migrations[2].sql[0], /Item sem proprietario valido/);
  assert.match(migrations[2].sql[1], /Cadastro de autor esperado/);
  assert.match(migrations[3].sql.join("\n"), /ALTER COLUMN "libraryUuid" SET NOT NULL/);

  const dialect = new PgDialect();
  const statements = [];
  const transaction = {
    async execute(query) {
      statements.push(dialect.sqlToQuery(query).sql);
    },
  };
  const session = {
    async execute() {},
    async all() { return []; },
    async transaction(callback) { await callback(transaction); },
  };
  await dialect.migrate(migrations, session, {});
  const baseline = statements.findIndex((sql) => sql.includes("SELECT 1;"));
  const structure = statements.findIndex((sql) => sql.includes('CREATE TABLE "library"'));
  const conversion = statements.findIndex((sql) => sql.includes("INSERT INTO library"));
  const required = statements.findIndex((sql) => sql.includes('ALTER COLUMN "libraryUuid" SET NOT NULL'));
  assert.ok(baseline >= 0 && baseline < structure && structure < conversion && conversion < required);
  assert.equal(statements.filter((sql) => sql.includes('"hash", "created_at"')).length, 4);
});
