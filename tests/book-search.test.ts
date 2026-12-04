import assert from "node:assert/strict";
import test from "node:test";

import { bookSearchResponseSchema, bookSearchSchema, bookSearchTerms } from "../src/dto/book-search";

test("valida critérios e normaliza o ISBN sem perder zeros", () => {
  const result = bookSearchSchema.parse({ isbn: "0-306-40615-2", title: "", author: "" });
  assert.equal(result.isbn, "0306406152");
  assert.equal(bookSearchTerms(result), "isbn:0306406152");
  assert.equal(bookSearchSchema.safeParse({ isbn: "123", title: "", author: "" }).success, false);
  assert.equal(bookSearchSchema.safeParse({ isbn: "0306406153" }).success, false);
  assert.equal(bookSearchSchema.safeParse({ isbn: "9788535914849" }).success, true);
  assert.equal(bookSearchSchema.parse({ isbn: "0-8044-2957-x" }).isbn, "080442957X");
  assert.equal(bookSearchSchema.safeParse({ isbn: "", title: "", author: "" }).success, false);
});

test("combina título e autor com termos delimitados", () => {
  const query = bookSearchSchema.parse({ isbn: "", title: "A \"vida\"", author: "Ana Silva", startIndex: 10 });
  assert.equal(bookSearchTerms(query), 'intitle:"A  vida" inauthor:"Ana Silva"');
  assert.equal(query.startIndex, 10);
  assert.equal(bookSearchSchema.safeParse({ title: '""' }).success, false);
  assert.equal(bookSearchSchema.safeParse({ title: "Livro", startIndex: -1 }).success, false);
});

test("aceita resultados vazios ou sem metadados opcionais", () => {
  assert.deepEqual(bookSearchResponseSchema.parse({ totalItems: 0 }), { totalItems: 0, items: [] });
  assert.equal(bookSearchResponseSchema.parse({ totalItems: 1, items: [{ id: "abc" }] }).items[0].id, "abc");
  assert.equal(bookSearchResponseSchema.safeParse({ totalItems: "1", items: [] }).success, false);
});
