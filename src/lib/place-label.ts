type PlaceLabelEntry = { id: string; libraryId: string; parentId: string | null; label: string };

export function placeLabels(places: PlaceLabelEntry[]) {
  const byId = new Map(places.map((entry) => [entry.id, entry]));
  return places.map((entry) => {
    const labels = [entry.label];
    const visited = new Set([entry.id]);
    let parentId = entry.parentId;
    while (parentId && !visited.has(parentId)) {
      const parent = byId.get(parentId);
      if (!parent || parent.libraryId !== entry.libraryId) break;
      labels.unshift(parent.label);
      visited.add(parentId);
      parentId = parent.parentId;
    }
    return { id: entry.id, libraryId: entry.libraryId, label: labels.join(" / ") };
  });
}
