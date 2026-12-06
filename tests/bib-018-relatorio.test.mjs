import assert from "node:assert/strict";
import test from "node:test";
import { buildReport } from "../scripts/bib-018-relatorio.mjs";

test("identifica os pares previstos e registra vínculos adicionais", () => {
  const expected = [{ type: "author", id: "a", count: 2, hash: "correto" }];
  const records = [{ type: "author", id: "a", deleted: true }];
  const links = [{ type: "author", id: "a", item_id: "2" }, { type: "author", id: "a", item_id: "1" }, { type: "genre", id: "b", item_id: "3" }];
  const result = buildReport(expected, records, links, [{ type: "author", id: "a", total: 2, hash: "correto" }]);
  assert.equal(result.targets[0].matches, true);
  assert.deepEqual(result.targets[0].item_ids, ["1", "2"]);
  assert.deepEqual(result.additional, [links[2]]);
});

test("sinaliza cadastro ativo, vínculos ausentes e assinatura divergente", () => {
  const expected = [{ type: "author", id: "a", count: 2, hash: "correto" }];
  assert.equal(buildReport(expected, [], [], []).targets[0].matches, false);
  assert.equal(buildReport(expected, [{ type: "author", id: "a", deleted: false }], [], [{ type: "author", id: "a", total: 2, hash: "correto" }]).targets[0].matches, false);
  assert.equal(buildReport(expected, [{ type: "author", id: "a", deleted: true }], [], [{ type: "author", id: "a", total: 2, hash: "outro" }]).targets[0].matches, false);
});
