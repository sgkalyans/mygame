// Generates kolam puzzles for lands 2-5 into data/kolams.json (keeps the hand-made land 1 puzzles).
// Puzzles are unions of closed loops (squares, diamonds) so they are connected with few odd vertices; each is verified solvable.
// Run: node tools/make_kolams.mjs
import fs from 'fs';
import { analyze, isSolvable, solve, validatePath, expandEdges } from '../src/kolam/checker.js';
const file = new URL('../data/kolams.json', import.meta.url), data = JSON.parse(fs.readFileSync(file));
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const line = (a, b) => { const out = [], n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); for (let i = 0; i <= n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); return out; };
const loop = pts => { const out = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], seg = line(p, q); out.push(...(i ? seg.slice(1) : seg)); }); return out; };
const sq = (x, y, w, h) => loop([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
const dia = (cx, cy, r) => loop([[cx - r, cy], [cx, cy - r], [cx + r, cy], [cx, cy + r]]);
const mirror = (path, n, mx, my) => path.map(([x, y]) => [mx ? n - 1 - x : x, my ? n - 1 - y : y]);

function make(spec) {
  const R = rng(spec.seed), n = spec.n;
  for (let tries = 0; tries < 60000; tries++) {
    const paths = [], k = 2 + Math.floor(R() * 3), sym = R() < 0.6;
    for (let i = 0; i < k; i++) {
      let m;
      if (R() < 0.5) { const w = 1 + Math.floor(R() * (n - 2)), h = 1 + Math.floor(R() * (n - 2)); m = sq(Math.floor(R() * (n - w)), Math.floor(R() * (n - h)), w, h); }
      else { const r = 1 + Math.floor(R() * Math.floor((n - 1) / 2)); m = dia(r + Math.floor(R() * (n - 2 * r)), r + Math.floor(R() * (n - 2 * r)), r); }
      paths.push(m); if (sym) { paths.push(mirror(m, n, 1, 0)); if (R() < 0.7) { paths.push(mirror(m, n, 0, 1)); paths.push(mirror(m, n, 1, 1)); } }
    }
    if (spec.tail) { const v = paths[0][Math.floor(R() * paths[0].length)], d = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(R() * 4)], w = [v[0] + d[0], v[1] + d[1]]; if (w[0] >= 0 && w[1] >= 0 && w[0] < n && w[1] < n) paths.push([v, w]); }
    if (paths.some(p => p.some(([x, y]) => x < 0 || y < 0 || x >= n || y >= n))) continue;
    const puzzle = { id: spec.id, cols: n, rows: n, paths, ...(spec.dark ? { dark: true } : {}) }, a = analyze(puzzle);
    if (a.edges.length < spec.min || a.edges.length > spec.max || !isSolvable(puzzle)) continue;
    const used = new Set(a.edges.flatMap(e => [e.a.join(), e.b.join()])); if (used.size < spec.minDots) continue; // must reach many dots
    return puzzle;
  }
  throw new Error('no puzzle for ' + spec.id);
}
const D = (id, n, seed, min, max, extra = {}) => ({ id, n, seed, min, max, minDots: Math.floor(n * n * 0.55), ...extra });
const SPECS = [
  D('f1', 4, 21, 10, 16), D('f2', 4, 22, 12, 20, { tail: true }), D('f3', 5, 23, 14, 24), D('fh1', 5, 24, 26, 40), D('fh2', 5, 25, 28, 44, { tail: true }),
  D('c1', 4, 31, 12, 20), D('c2', 5, 32, 16, 26, { tail: true }), D('c3', 5, 33, 18, 30), D('ch1', 5, 34, 30, 44), D('ch2', 6, 35, 32, 50),
  D('m1', 5, 41, 18, 28), D('m2', 5, 42, 20, 32, { tail: true }), D('m3', 6, 43, 22, 36), D('mh1', 6, 44, 38, 56), D('mh2', 6, 45, 40, 60, { tail: true }),
  D('w1', 6, 51, 24, 38), D('w2', 6, 52, 26, 40, { tail: true }), D('w3', 6, 53, 28, 44), D('wh1', 6, 54, 42, 62, { dark: true }), D('wh2', 6, 55, 44, 66, { dark: true, tail: true }),
];
for (const s of SPECS) {
  const p = make(s); data[s.id] = p; const sol = solve(p);
  console.log(s.id, `${p.cols}x${p.rows}`, 'edges', expandEdges(p).length, 'odd', analyze(p).odd.length, validatePath(p, sol).complete ? 'ok' : 'FAIL');
}
fs.writeFileSync(file, '{\n' + Object.entries(data).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
