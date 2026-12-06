import assert from "node:assert/strict";
import test from "node:test";
import { placeLabels } from "../src/lib/place-label";

test("apresenta o caminho de locais e limita referências inválidas", () => {
  const result = placeLabels([
    { id: "a", libraryId: "1", parentId: null, label: "Estante" },
    { id: "b", libraryId: "1", parentId: "a", label: "Prateleira" },
    { id: "c", libraryId: "1", parentId: "b", label: "Caixa" },
    { id: "d", libraryId: "2", parentId: "a", label: "Outro" },
  ]);
  assert.equal(result.find((entry) => entry.id === "c")?.label, "Estante / Prateleira / Caixa");
  assert.equal(result.find((entry) => entry.id === "d")?.label, "Outro");
});
