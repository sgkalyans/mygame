// Generates data/lands/paddy.json (Land 1) and checks that every area is reachable.
// Legend: . grass  , path  " paddy crop  ~ pond(solid)  T tree(solid)  f fence(solid)
//         h house(solid)  G area gate  B boss gate  b bush(breakable)  p pot(breakable)
const fs = require('fs');
const W = 80, H = 36, g = Array.from({ length: H }, () => Array(W).fill('.'));
const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = c; };
const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c); };
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

// paddy fields across the north screens and parts of the south
for (let y = 0; y < 12; y++) for (let x = 0; x < W; x++) if (x % 6 < 4 && y % 4 < 2) g[y][x] = '"';
// hub: crossroads of path
rect(20, 17, 59, 18, ','); rect(29, 12, 30, 23, ',');
rect(9, 11, 10, 17, ','); rect(9, 18, 10, 24, ','); rect(49, 18, 50, 24, ',');
// houses (3x2) with doorstep pots
for (const [x, y] of [[23, 13], [33, 13], [23, 20], [33, 20], [43, 13]]) { rect(x, y, x + 2, y + 1, 'h'); set(x + 3, y + 2, 'p'); }
// pond
rect(46, 20, 52, 22, '~'); rect(47, 19, 51, 19, '~');
rect(46, 20, 52, 22, '~'); rect(49, 20, 50, 24, ',');
// Area 1 (paddy terraces, NW screen), Area 2 (sugarcane grove, SE-centre), Area 3 (temple pond, SW)
rect(0, 11, 19, 11, 'f'); rect(19, 0, 19, 11, 'f'); set(9, 11, 'G'); set(10, 11, 'G');
rect(0, 24, 19, 24, 'f'); rect(19, 24, 19, 35, 'f'); set(9, 24, 'G'); set(10, 24, 'G');
rect(40, 24, 59, 24, 'f'); rect(40, 24, 40, 35, 'f'); rect(59, 24, 59, 35, 'f'); set(49, 24, 'G'); set(50, 24, 'G');
for (let y = 25; y < 35; y++) for (let x = 41; x < 59; x++) if (x % 3 === 0 && y % 2 === 0) g[y][x] = 'T'; // sugarcane rows
rect(6, 28, 13, 31, '~'); rect(9, 25, 10, 28, ','); // temple pond
// boss arena (NE-centre-right)
rect(60, 12, 79, 23, ','); rect(60, 12, 79, 12, 'f'); rect(60, 23, 79, 23, 'f'); rect(60, 12, 60, 23, 'f');
set(60, 17, 'B'); set(60, 18, 'B'); rect(71, 16, 72, 19, '.');
// scatter bushes and pots on grass
for (let i = 0; i < 90; i++) { const x = 1 + (rnd() * (W - 2) | 0), y = 1 + (rnd() * (H - 2) | 0); if (g[y][x] === '.') set(x, y, rnd() < .7 ? 'b' : 'p'); }
// outer ring of trees
for (let x = 0; x < W; x++) { set(x, 0, 'T'); set(x, H - 1, 'T'); } for (let y = 0; y < H; y++) { set(0, y, 'T'); set(W - 1, y, 'T'); }
const spawn = { x: 28, y: 17 };
const npcs = [{ id: 'horse', kind: 'horse', x: 27, y: 16 }, { id: 'elder', kind: 'elder', x: 31, y: 16 }, { id: 'grandmother', kind: 'grandmother', x: 31, y: 19 }];
const items = [{ id: 'clay_pot', x: 14, y: 6 }, { id: 'sugarcane', x: 55, y: 31 }, { id: 'rice_flour', x: 15, y: 33 }];
for (const i of items) set(i.x, i.y, '.');
const kolams = [
  { id: 'k1', puzzle: 'p1', x: 12, y: 13, opens: [[9, 11], [10, 11]] },
  { id: 'k2', puzzle: 'p2', x: 12, y: 22, opens: [[9, 24], [10, 24]] },
  { id: 'k3', puzzle: 'p3', x: 47, y: 23, opens: [[49, 24], [50, 24]] },
  { id: 'k4', puzzle: 'h1', x: 40, y: 15, opens: [], bonus: true },
  { id: 'k5', puzzle: 'h2', x: 44, y: 27, opens: [], bonus: true }];
for (const k of kolams) set(k.x, k.y, '.');
// Gloom Imps and Grey Crows: none inside the village hub (x 20-39 and y 12-23 stays safe)
const enemies = [
  { kind: 'imp', x: 5, y: 5 }, { kind: 'imp', x: 14, y: 8 }, { kind: 'crow', x: 6, y: 9 },
  { kind: 'imp', x: 46, y: 28 }, { kind: 'imp', x: 54, y: 27 }, { kind: 'imp', x: 52, y: 33 }, { kind: 'crow', x: 44, y: 32 },
  { kind: 'imp', x: 4, y: 33 }, { kind: 'imp', x: 16, y: 27 }, { kind: 'crow', x: 16, y: 32 },
  { kind: 'imp', x: 26, y: 5 }, { kind: 'imp', x: 48, y: 6 }, { kind: 'crow', x: 36, y: 8 }, { kind: 'imp', x: 66, y: 6 }, { kind: 'crow', x: 70, y: 8 }, { kind: 'imp', x: 26, y: 30 }];
const boss = { x: 72, y: 17 };
const zones = [{ id: 'paddy terraces', x0: 0, y0: 0, x1: 19, y1: 11 }, { id: 'temple pond', x0: 0, y0: 24, x1: 19, y1: 35 }, { id: 'sugarcane grove', x0: 40, y0: 24, x1: 59, y1: 35 }, { id: 'arena', x0: 60, y0: 12, x1: 79, y1: 23 }];
for (const e of enemies) if ('bp'.includes(g[e.y][e.x])) set(e.x, e.y, '.');
for (let y = 15; y <= 19; y++) for (let x = 26; x <= 31; x++) if (g[y][x] !== 'h') set(x, y, ',');
for (const n of npcs) set(n.x, n.y, ',');

// reachability check (gates treated as open; breakables as walkable)
const solid = c => '#TfhG~B'.includes(c) && c !== 'G' && c !== 'B';
const seen = new Set([spawn.x + ',' + spawn.y]), q = [[spawn.x, spawn.y]];
while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || solid(g[ny][nx]) || seen.has(nx + ',' + ny)) continue; seen.add(nx + ',' + ny); q.push([nx, ny]); } }
const targets = { area1: [9, 5], area2: [50, 30], area3: [3, 27], boss: [70, 17] };
for (const [n, [x, y]] of Object.entries(targets)) { let c = g[y][x]; if (solid(c)) throw new Error(n + ' target is solid'); if (!seen.has(x + ',' + y)) throw new Error(n + ' unreachable'); }
for (const o of [...npcs, ...items, ...kolams, ...enemies, boss]) { if (solid(g[o.y][o.x]) || !seen.has(o.x + ',' + o.y)) throw new Error((o.id || o.kind || 'boss') + ' misplaced at ' + o.x + ',' + o.y + ' tile ' + g[o.y][o.x]); }
// and with gates closed, areas must NOT be reachable
const closed = c => '#TfhG~B'.includes(c); const s2 = new Set([spawn.x + ',' + spawn.y]), q2 = [[spawn.x, spawn.y]];
while (q2.length) { const [x, y] = q2.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || closed(g[ny][nx]) || s2.has(nx + ',' + ny)) continue; s2.add(nx + ',' + ny); q2.push([nx, ny]); } }
for (const [n, [x, y]] of Object.entries(targets)) if (s2.has(x + ',' + y)) throw new Error(n + ' reachable with gates closed');
fs.writeFileSync(__dirname + '/../data/lands/paddy.json', JSON.stringify({ name: 'Paddy Farmlands', w: W, h: H, spawn, areas: targets, npcs, items, kolams, enemies, boss, zones, rows: g.map(r => r.join('')) }, null, 0).replace(/","/g, '",\n"'));
console.log('ok, reachable tiles:', seen.size);
