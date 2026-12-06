export function buildReport(expected, records, links, signatures) {
  const targets = expected.map((target) => {
    const record = records.find((entry) => entry.type === target.type && entry.id === target.id);
    const signature = signatures.find((entry) => entry.type === target.type && entry.id === target.id);
    const items = links.filter((entry) => entry.type === target.type && entry.id === target.id).map((entry) => entry.item_id).sort();
    const count = signature?.total ?? 0;
    const hash = signature?.hash ?? null;
    return { type: target.type, id: target.id, deleted: record?.deleted ?? null, expected_count: target.count, count, expected_hash: target.hash, hash, matches: record?.deleted === true && count === target.count && hash === target.hash, item_ids: items };
  });
  const additional = links.filter((entry) => !expected.some((target) => target.type === entry.type && target.id === entry.id));
  return { targets, additional };
}
