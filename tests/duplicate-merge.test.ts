import assert from "node:assert/strict";
import test from "node:test";
import { duplicateMergeSchema } from "../src/dto/duplicate-merge";

const keepId = "00000000-0000-4000-8000-000000000001";
const removeId = "00000000-0000-4000-8000-000000000002";

test("exige cadastros distintos e um tipo de catálogo válido", () => {
  assert.equal(duplicateMergeSchema.safeParse({ type: "author", keepId, removeIds: [removeId] }).success, true);
  assert.equal(duplicateMergeSchema.safeParse({ type: "author", keepId, removeIds: [keepId] }).success, false);
  assert.equal(duplicateMergeSchema.safeParse({ type: "author", keepId, removeIds: [removeId, removeId] }).success, false);
  assert.equal(duplicateMergeSchema.safeParse({ type: "location", keepId, removeIds: [removeId] }).success, false);
  assert.equal(duplicateMergeSchema.safeParse({ type: "author", keepId, removeIds: [] }).success, false);
});
