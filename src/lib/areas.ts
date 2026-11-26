export type AreaLike = { name: string; minOrder: number; fee: number };

// Villages with the same conditions in one line: "od 500 Kč – Lubná, Lužná I".
export function groupAreas(areas: AreaLike[]) {
  const groups = new Map<string, { minOrder: number; fee: number; names: string[] }>();
  for (const a of areas) {
    const key = `${a.minOrder}:${a.fee}`;
    const group = groups.get(key) ?? { minOrder: a.minOrder, fee: a.fee, names: [] };
    group.names.push(a.name);
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => a.minOrder - b.minOrder || a.fee - b.fee);
}
