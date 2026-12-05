import assert from "node:assert/strict";
import test from "node:test";
import { libraryNameSchema, libraryShareSchema } from "../src/dto/library";

test("nomes de bibliotecas são validados e normalizados", () => {
  assert.deepEqual(libraryNameSchema.parse({ name: "  Leituras  " }), { name: "Leituras" });
  assert.equal(libraryNameSchema.safeParse({ name: "  " }).success, false);
  assert.equal(libraryNameSchema.safeParse({ name: "x".repeat(201) }).success, false);
});

test("compartilhamentos normalizam email sem alterar pontos ou sufixos", () => {
  assert.deepEqual(libraryShareSchema.parse({ email: "  Pessoa.Teste+Livros@Example.COM  " }), { email: "pessoa.teste+livros@example.com" });
  assert.equal(libraryShareSchema.safeParse({ email: "sem-arroba" }).success, false);
});
