export function topoSortOrThrow(nodes: string[], edges: Array<{ from: string; to: string }>): string[] {
  // edge: from -> to means "from must finish before to can start"
  const inDeg = new Map<string, number>();
  const adj = new Map<string, string[]>();

  for (const n of nodes) {
    inDeg.set(n, 0);
    adj.set(n, []);
  }
  for (const e of edges) {
    if (!adj.has(e.from) || !adj.has(e.to)) continue;
    adj.get(e.from)!.push(e.to);
    inDeg.set(e.to, (inDeg.get(e.to) ?? 0) + 1);
  }

  const q: string[] = [];
  for (const [n, d] of inDeg.entries()) if (d === 0) q.push(n);

  const out: string[] = [];
  while (q.length) {
    const n = q.shift()!;
    out.push(n);
    for (const m of adj.get(n)!) {
      inDeg.set(m, (inDeg.get(m) ?? 0) - 1);
      if (inDeg.get(m) === 0) q.push(m);
    }
  }
  // @upgrade: Improve cycle error reporting by reconstructing the exact cycle path,
  // rather than listing all nodes with remaining in-degree.
  if (out.length !== nodes.length) {
    const cyc = [...inDeg.entries()].filter(([, d]) => d! > 0).map(([n]) => n);
    throw new Error(`Dependency cycle detected involving: ${cyc.join(", ")}`);
  }

  return out;
}
