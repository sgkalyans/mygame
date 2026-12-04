// Kolam puzzle logic (pure, no DOM). A puzzle is { id, cols, rows, paths: [[[x,y],...], ...] }.
// Consecutive points of a polyline are one edge each. Solved = one continuous line using every edge exactly once.
export const vkey = (x, y) => x + ',' + y;
export const edgeKey = (a, b) => [vkey(...a), vkey(...b)].sort().join('|');

export function expandEdges(puzzle) {
  const seen = new Map();
  for (const path of puzzle.paths) for (let i = 0; i + 1 < path.length; i++) {
    const k = edgeKey(path[i], path[i + 1]);
    if (!seen.has(k)) seen.set(k, { a: path[i], b: path[i + 1], k });
  }
  return [...seen.values()];
}
export function buildGraph(edges) {
  const adj = new Map();
  const add = (p, q, k) => { const id = vkey(...p); if (!adj.has(id)) adj.set(id, { p, n: [] }); adj.get(id).n.push({ p: q, k }); };
  for (const e of edges) { add(e.a, e.b, e.k); add(e.b, e.a, e.k); }
  return adj;
}
export function analyze(puzzle) {
  const edges = expandEdges(puzzle), adj = buildGraph(edges);
  const odd = [...adj.values()].filter(v => v.n.length % 2).map(v => v.p);
  const ids = [...adj.keys()]; const seen = new Set(ids.length ? [ids[0]] : []), stack = ids.length ? [ids[0]] : [];
  while (stack.length) for (const n of adj.get(stack.pop()).n) { const id = vkey(...n.p); if (!seen.has(id)) { seen.add(id); stack.push(id); } }
  return { edges, adj, odd, connected: seen.size === ids.length };
}
export const isSolvable = puzzle => { const a = analyze(puzzle); return a.edges.length > 0 && a.connected && (a.odd.length === 0 || a.odd.length === 2); };

// Hierholzer: returns a vertex list that solves the puzzle, or null.
export function solve(puzzle) {
  if (!isSolvable(puzzle)) return null;
  const { edges, adj, odd } = analyze(puzzle), used = new Set(), start = odd.length ? odd[0] : edges[0].a, out = [], stack = [start];
  while (stack.length) {
    const p = stack[stack.length - 1], next = adj.get(vkey(...p)).n.find(n => !used.has(n.k));
    if (next) { used.add(next.k); stack.push(next.p); } else out.push(stack.pop());
  }
  return out.reverse();
}
// Checks a drawn vertex list: every step is an edge, none repeated. complete = all edges used.
export function validatePath(puzzle, verts) {
  const edges = expandEdges(puzzle), all = new Set(edges.map(e => e.k)), used = new Set();
  for (let i = 0; i + 1 < verts.length; i++) {
    const k = edgeKey(verts[i], verts[i + 1]);
    if (!all.has(k)) return { ok: false, complete: false, error: 'not an edge' };
    if (used.has(k)) return { ok: false, complete: false, error: 'edge reused' };
    used.add(k);
  }
  return { ok: true, complete: used.size === all.size };
}
