// Generates data/lands/<id>.json for all five lands. Run: node tools/make_lands.js
// Each land is built in a shared canonical layout (hub centre, 3 gated areas, boss arena east, road exit),
// decorated with land-specific terrain, validated, then optionally flipped for a different feel.
// Tiles: . ground  , path  " paddy  ~ deep water  s shallow water (needs swim)  T tree  R rock  y thorn  f fence  h hut
//        M temple (3x3 block)  G area gate  B boss gate  X road to next land (closed until the festival)  b bush  p pot (breakable)
const fs = require('fs');
const W = 80, H = 36;
const SOLID = '#TfhMGB~RyX';
const rngf = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

const LANDS = [
  { id: 'paddy', seed: 11, flip: [0, 0], boss: 'crow', exit: true, mix: { imp: .6, crow: .4 }, enemies: 16, kolams: ['p1', 'p2', 'p3', 'h1', 'h2'],
    items: [['clay_pot', '#c0623a'], ['sugarcane', '#7fc050'], ['rice_flour', '#f4f0e0']], sq: [['#e8e8e0'], ['#c0392b']] },
  { id: 'forest', seed: 22, flip: [1, 0], boss: 'tiger', exit: true, mix: { imp: .35, bat: .45, crow: .2 }, enemies: 18, kolams: ['f1', 'f2', 'f3', 'fh1', 'fh2'],
    items: [['horn_paint', '#e03a4a'], ['bell_garland', '#f2c230'], ['flower_wreath', '#f06a8a']], sq: [['#2f8a5a'], ['#d9a020']] },
  { id: 'coast', seed: 33, flip: [0, 1], boss: 'crab', exit: true, mix: { imp: .4, crow: .3, bat: .3 }, enemies: 20, kolams: ['c1', 'c2', 'c3', 'ch1', 'ch2'],
    items: [['fishing_net', '#c8d8e0'], ['conch_shell', '#f0c0a0'], ['boat_flags', '#e0603a']], sq: [['#3a78b8'], ['#e07a2a']] },
  { id: 'hills', border: 'R', seed: 44, flip: [1, 1], boss: 'serpent', exit: true, mix: { bat: .5, imp: .3, crow: .2 }, enemies: 22, kolams: ['m1', 'm2', 'm3', 'mh1', 'mh2'],
    items: [['oil_lamp', '#f2c230'], ['ghee_jar', '#e8d080'], ['cotton_wick', '#f4f0e0']], sq: [['#8a70c0'], ['#58a8a0']], swimPocket: true, darkZone: 'temple pond' },
  { id: 'waste', border: 'R', seed: 55, flip: [1, 0], boss: 'gloom', exit: false, mix: { imp: .35, bat: .35, crow: .3 }, enemies: 24, kolams: ['w1', 'w2', 'w3', 'wh1', 'wh2'],
    items: [['parai_skin', '#c8a070'], ['rain_stone', '#7aa0c8'], ['water_pot', '#b5532e']], sq: [['#d9a020'], ['#a04a2a']], darkZone: 'sugarcane grove' },
];

function build(L, attempt) {
  const R = rngf(L.seed * 1000 + attempt * 7919), g = Array.from({ length: H }, () => Array(W).fill('.'));
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = c; };
  const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c); };
  const ents = { horse: [27, 16], elder: [31, 16], grandmother: [31, 19], champion: [35, 16], sq1: [22, 19], sq2: [37, 19] };
  const items = [[14, 6], [55, 31], [15, 33]], stones = [[12, 13], [12, 22], [47, 23], [40, 15], [44, 27]], sqItems = [[30, 5], [28, 30]];
  const keep = [...Object.values(ents), ...items, ...stones, ...sqItems, [28, 17], [72, 17]];
  const protectedTile = (x, y) => keep.some(([a, b]) => Math.abs(a - x) <= 2 && Math.abs(b - y) <= 2) || (x >= 20 && x <= 59 && y >= 12 && y <= 23) || (x >= 60 && y >= 12 && y <= 23);
  const blob = (cx, cy, r, c, force) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r && g[y]?.[x] === '.' && (force || !protectedTile(x, y))) set(x, y, c); };
  const scatter = (n, c) => { for (let i = 0; i < n; i++) { const x = 1 + Math.floor(R() * (W - 2)), y = 1 + Math.floor(R() * (H - 2)); if (g[y][x] === '.' && !protectedTile(x, y)) set(x, y, c); } };
  // skeleton: hub paths, houses, gated areas, boss arena
  rect(20, 17, 59, 18, ','); rect(29, 12, 30, 23, ','); rect(9, 11, 10, 17, ','); rect(9, 18, 10, 24, ','); rect(49, 18, 50, 24, ',');
  for (const [x, y] of [[23, 13], [33, 13], [23, 20], [33, 20], [43, 13]]) { rect(x, y, x + 2, y + 1, 'h'); if (R() < 0.8) set(x + 3, y + 2, 'p'); }
  rect(0, 11, 19, 11, 'f'); rect(19, 0, 19, 11, 'f'); set(9, 11, 'G'); set(10, 11, 'G');
  rect(0, 24, 19, 24, 'f'); rect(19, 24, 19, 35, 'f'); set(9, 24, 'G'); set(10, 24, 'G');
  rect(40, 24, 59, 24, 'f'); rect(40, 24, 40, 35, 'f'); rect(59, 24, 59, 35, 'f'); set(49, 24, 'G'); set(50, 24, 'G');
  rect(60, 12, 79, 23, ','); rect(60, 12, 79, 12, 'f'); rect(60, 23, 79, 23, 'f'); rect(60, 12, 60, 23, 'f'); set(60, 17, 'B'); set(60, 18, 'B');
  rect(9, 25, 10, 28, ',');
  // land-specific terrain
  if (L.id === 'paddy') {
    for (let y = 0; y < 12; y++) for (let x = 0; x < W; x++) if (x % 6 < 4 && y % 4 < 2 && g[y][x] === '.') g[y][x] = '"';
    rect(46, 20, 52, 22, '~'); rect(47, 19, 51, 19, '~'); rect(49, 20, 50, 24, ','); scatter(70, 'b'); scatter(20, 'p');
  } else if (L.id === 'forest') {
    for (let i = 0; i < 46; i++) blob(2 + R() * 76, 1 + R() * 34, 1.2 + R() * 2.4, 'T');
    rect(3, 15, 9, 20, 'f'); rect(4, 16, 8, 19, '.'); set(6, 15, '.'); scatter(90, 'b'); scatter(20, 'p');
  } else if (L.id === 'coast') {
    for (let x = 0; x < W; x++) { for (let y = 0; y < 4; y++) if (g[y][x] === '.') set(x, y, '~'); if (g[4][x] === '.') set(x, 4, 's'); } rect(46, 20, 52, 22, 's'); rect(47, 21, 51, 21, '~'); rect(49, 20, 50, 24, ',');
    for (let i = 0; i < 30; i++) blob(2 + R() * 76, 6 + R() * 28, 0.5 + R() * 1.2, 'T');
    for (let i = 0; i < 8; i++) { const x = 2 + Math.floor(R() * 70), y = 6 + Math.floor(R() * 5); for (let k = 0; k < 4; k++) if (g[y][x + k] === '.' && !protectedTile(x + k, y)) set(x + k, y, 'f'); }
    scatter(50, 'b'); scatter(25, 'p');
  } else if (L.id === 'hills') {
    for (let i = 0; i < 34; i++) blob(2 + R() * 76, 1 + R() * 34, 1.2 + R() * 2.2, 'R');
    for (let i = 0; i < 6; i++) blob(4 + R() * 70, 3 + R() * 30, 1.2 + R() * 1.2, 's');
    for (let i = 0; i < 7; i++) blob(2 + R() * 16, 26 + R() * 8, 1, 'R', true); // cave pillars
    scatter(110, 'b'); scatter(14, 'p');
  } else {
    for (let i = 0; i < 30; i++) blob(2 + R() * 76, 1 + R() * 34, 1.2 + R() * 2.4, 'y');
    for (let i = 0; i < 26; i++) blob(2 + R() * 76, 1 + R() * 34, 1.1 + R() * 2, 'R');
    for (let i = 0; i < 6; i++) blob(42 + R() * 14, 26 + R() * 7, 0.8, 'R', true); scatter(40, 'p'); scatter(25, 'b');
  }
  for (const [x, y] of [[9, 11], [10, 11], [9, 24], [10, 24], [49, 24], [50, 24]]) set(x, y, 'G'); // keep gates intact over any terrain
  if (L.exit) { set(79, 5, 'X'); set(79, 6, 'X'); }
  for (let x = 0; x < W; x++) for (const y of [0, H - 1]) if (!'~sX'.includes(g[y][x])) set(x, y, L.border || 'T'); // outer border
  for (let y = 0; y < H; y++) for (const x of [0, W - 1]) if (!'~sX'.includes(g[y][x])) set(x, y, L.border || 'T');
  rect(3, 29, 5, 31, 'M'); // temple (3x3 solid block) in the temple-pond area
  // clear entity tiles; swim pocket (shallow ring) around the optional kolam in the hills
  for (const [x, y] of [...Object.values(ents), ...items, ...stones, ...sqItems]) set(x, y, '.');
  for (const [x, y] of Object.values(ents)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (SOLID.includes(g[y + dy][x + dx])) set(x + dx, y + dy, '.');
  if (L.swimPocket) { for (let y = 25; y <= 29; y++) for (let x = 42; x <= 46; x++) if (g[y][x] !== '.' || Math.abs(x - 44) === 2 || Math.abs(y - 27) === 2) set(x, y, Math.abs(x - 44) <= 1 && Math.abs(y - 27) <= 1 ? '.' : 's'); }
  // ----- validation -----
  const walk = (c, o) => c === 's' ? o.swim : !SOLID.includes(c) || (o.open && 'GBX'.includes(c));
  const flood = o => { const seen = new Set(['28,17']), q = [[28, 17]]; while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(nx + ',' + ny) || !walk(g[ny][nx], o)) continue; seen.add(nx + ',' + ny); q.push([nx, ny]); } } return seen; };
  const open = flood({ open: true, swim: false }), openSwim = flood({ open: true, swim: true }), closed = flood({ open: false, swim: true });
  const need = [...Object.values(ents), ...items, ...stones.slice(0, 4), ...sqItems, [72, 17], ...(L.exit ? [[79, 5], [79, 6]] : [])];
  for (const [x, y] of need) if (!open.has(x + ',' + y)) return { err: 'unreachable ' + x + ',' + y };
  if (!(L.swimPocket ? openSwim : open).has('44,27')) return { err: 'k5 unreachable' };
  if (L.swimPocket && open.has('44,27')) return { err: 'k5 should need swim' };
  for (const [x, y] of [...items, [72, 17], [44, 27], [12, 13]]) { if (y === 13 && closed.has(x + ',' + y) === false) return { err: 'hub stone closed?' }; if (y !== 13 && closed.has(x + ',' + y)) return { err: 'gate leak ' + x + ',' + y }; }
  // enemies on reachable open ground
  const cand = []; for (const k of open) { const [x, y] = k.split(',').map(Number); if (!'.,"'.includes(g[y][x])) continue; if (x >= 20 && x <= 59 && y >= 12 && y <= 23) continue; if (x >= 60 && y >= 12 && y <= 23) continue; if (Math.abs(x - 28) < 10 && Math.abs(y - 17) < 8) continue; cand.push([x, y]); }
  const enemies = [], pick = () => { const r = R(); let a = 0; for (const [k, w] of Object.entries(L.mix)) { a += w; if (r < a) return k; } return 'imp'; };
  while (enemies.length < L.enemies && cand.length) { const [x, y] = cand.splice(Math.floor(R() * cand.length), 1)[0]; if (enemies.every(e => Math.hypot(e.x - x, e.y - y) > 5)) enemies.push({ kind: pick(), x, y }); }
  for (const e of enemies) if ('bp'.includes(g[e.y][e.x])) set(e.x, e.y, '.');
  return { g, ents, items, stones, sqItems, enemies };
}

function output(L) {
  let r; for (let a = 0; a < 300; a++) { r = build(L, a); if (!r.err) break; if (a === 299) throw new Error(L.id + ': ' + r.err); }
  const [fx, fy] = L.flip, X = x => fx ? W - 1 - x : x, Y = y => fy ? H - 1 - y : y, P = ([x, y]) => ({ x: X(x), y: Y(y) });
  const rows = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => r.g[Y(y)][X(x)]).join(''));
  const zr = (id, x0, y0, x1, y1) => ({ id, x0: Math.min(X(x0), X(x1)), x1: Math.max(X(x0), X(x1)), y0: Math.min(Y(y0), Y(y1)), y1: Math.max(Y(y0), Y(y1)), ...(L.darkZone === id ? { dark: true } : {}) });
  const rectT = (x0, y0, x1, y1) => ({ x0: Math.min(X(x0), X(x1)), x1: Math.max(X(x0), X(x1)), y0: Math.min(Y(y0), Y(y1)), y1: Math.max(Y(y0), Y(y1)) });
  const opens = [[[9, 11], [10, 11]], [[9, 24], [10, 24]], [[49, 24], [50, 24]], [], []];
  const npcs = [{ id: 'horse', kind: 'horse', ...P(r.ents.horse) }, { id: 'elder', kind: 'elder', ...P(r.ents.elder) }, { id: 'grandmother', kind: 'grandmother', ...P(r.ents.grandmother) }, { id: 'champion', kind: 'champion', color: L.champ || '#2a6a8a', ...P(r.ents.champion) },
    { id: 'sq1', kind: 'villager', color: L.sq[0][0], ...P(r.ents.sq1) }, { id: 'sq2', kind: 'villager', color: L.sq[1][0], ...P(r.ents.sq2) }];
  const out = { id: L.id, w: W, h: H, spawn: P([28, 17]), npcs,
    items: r.items.map((p, i) => ({ id: L.items[i][0], color: L.items[i][1], ...P(p) })), sqItems: r.sqItems.map((p, i) => ({ id: 'sq' + (i + 1), color: L.sq[i][0], ...P(p) })),
    kolams: r.stones.map((p, i) => ({ id: 'k' + (i + 1), puzzle: L.kolams[i], ...P(p), opens: opens[i].map(P), ...(i >= 3 ? { bonus: true } : {}) })),
    enemies: r.enemies.map(e => ({ kind: e.kind, ...P([e.x, e.y]) })), boss: { kind: L.boss, ...P([72, 17]) },
    arena: { start: rectT(62, 13, 78, 22), gate: [[60, 17], [60, 18]].map(P) },
    zones: [zr('paddy terraces', 0, 0, 19, 11), zr('temple pond', 0, 24, 19, 35), zr('sugarcane grove', 40, 24, 59, 35), zr('arena', 60, 12, 79, 23)],
    hub: rectT(20, 12, 59, 23), center: P([30, 18]), exit: L.exit ? [[79, 5], [79, 6]].map(P) : null, rows };
  fs.writeFileSync(`${__dirname}/../data/lands/${L.id}.json`, JSON.stringify(out, null, 0).replace(/"rows":\[/, '\n"rows":[\n').replace(/","/g, '",\n"').replace(/\]\}$/, '\n]}'));
  console.log(L.id.padEnd(7), 'enemies', out.enemies.length, 'flip', L.flip.join(''), 'boss', L.boss);
}
for (const L of LANDS) output(L);
