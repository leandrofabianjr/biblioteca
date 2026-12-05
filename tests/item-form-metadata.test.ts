import assert from "node:assert/strict";
import test from "node:test";

import { itemFormSchema, itemPayloadSchema } from "../src/dto/item-form";

const blankForm = { libraryUuid: "9c1e0ce4-6c91-46d5-8d70-0c5b5468ba91", authorIds: [], description: "Livro", genreIds: [], locationUuid: "", publisherIds: [], year: "2020", isbn: "", coverUrl: "", subtitle: "", synopsis: "", language: "", pageCount: "", googleBooksVolumeId: "", newRelations: [] };

test("campos novos opcionais não alteram o cadastro manual", () => {
  const payload = itemFormSchema.parse(blankForm);
  assert.equal(payload.isbn, null);
  assert.equal(payload.coverUrl, null);
  assert.equal(payload.pageCount, null);
  assert.equal(itemPayloadSchema.safeParse(payload).success, true);
});

test("ano vazio, ISBN inválido e URL insegura são rejeitados", () => {
  assert.equal(itemFormSchema.safeParse({ ...blankForm, libraryUuid: "" }).success, false);
  assert.equal(itemFormSchema.safeParse({ ...blankForm, year: "" }).success, false);
  assert.equal(itemFormSchema.safeParse({ ...blankForm, isbn: "9780544003416" }).success, false);
  assert.equal(itemFormSchema.safeParse({ ...blankForm, coverUrl: "http://example.com/capa" }).success, false);
  assert.equal(itemFormSchema.safeParse({ ...blankForm, coverUrl: "https://user:password@example.com/capa" }).success, false);
});

test("normaliza ISBN e número de páginas", () => {
  const payload = itemFormSchema.parse({ ...blankForm, isbn: "978-0-544-00341-5", pageCount: "300" });
  assert.equal(payload.isbn, "9780544003415");
  assert.equal(payload.pageCount, 300);
  assert.equal(itemPayloadSchema.safeParse(payload).success, true);
});
