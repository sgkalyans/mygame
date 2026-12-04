import { TILE } from '../renderer.js';
// Hand-drawn pixel art in code: houses, temple, swaying trees and rice, water, kolam doorsteps, people, the clay horse, festival item icons.
// Tile art is drawn through drawTile in tiles.js; the world sets the animation clock and the map each frame with setEnv.
export const env = { time: 0, tiles: [] };
export const setEnv = (time, tiles) => { env.time = time; env.tiles = tiles; };
export const at = (x, y) => env.tiles[y]?.[x];
export const hash = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 997;
const shade = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0'); return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); };
// Draw big art (w x h tiles) one tile at a time: the sprite is drawn at the block's corner and clipped to this tile.
function slice(r, px, py, ox, oy, draw) {
  const c = r.ctx; c.save(); c.beginPath(); c.rect(px - r.cam.x, py - r.cam.y, TILE, TILE); c.clip(); draw(px - ox * TILE, py - oy * TILE); c.restore();
}
const run = (x, y, ch, dx, dy) => { let n = 0; while (at(x + dx * (n + 1), y + dy * (n + 1)) === ch) n++; return n; };
export function drawHouse(r, x, y, P) { // a 3x2 block: tiled roof, door, windows, garland
  const ox = run(x, y, 'h', -1, 0), oy = run(x, y, 'h', 0, -1);
  slice(r, x * TILE, y * TILE, ox, oy, (sx, sy) => {
    const roof = P.roof, dark = shade(roof, .75), lite = shade(roof, 1.15);
    r.rect(sx + 2, sy + 12, 44, 20, P.wall); r.rect(sx + 2, sy + 28, 44, 4, shade(P.wall, .8)); r.rect(sx + 20, sy + 18, 9, 14, '#5a3418'); r.rect(sx + 21, sy + 19, 7, 13, '#7a4a22');
    r.rect(sx + 8, sy + 17, 6, 6, '#5a3418'); r.rect(sx + 9, sy + 18, 4, 4, '#f0e0b0'); r.rect(sx + 34, sy + 17, 6, 6, '#5a3418'); r.rect(sx + 35, sy + 18, 4, 4, '#f0e0b0');
    r.rect(sx, sy + 2, 48, 12, roof); for (let i = 0; i < 6; i++) r.rect(sx + i * 8, sy + 2, 1, 12, dark); r.rect(sx, sy + 13, 48, 2, dark); r.rect(sx + 4, sy, 40, 3, lite);
    for (let i = 0; i < 4; i++) r.rect(sx + 19 + i * 3, sy + 16, 2, 2, i % 2 ? '#3f9636' : '#f29a1f'); // door garland
  });
}
export function drawTemple(r, x, y, P) { // a 3x3 block: stepped gopuram with a golden finial
  const ox = run(x, y, 'M', -1, 0), oy = run(x, y, 'M', 0, -1);
  slice(r, x * TILE, y * TILE, ox, oy, (sx, sy) => {
    r.rect(sx, sy + 36, 48, 12, shade(P.wall, 1.05)); r.rect(sx + 18, sy + 38, 12, 10, '#5a3418'); r.rect(sx + 19, sy + 39, 10, 9, '#7a4a22');
    for (let i = 0; i < 5; i++) { const w = 44 - i * 8, h = 7, x0 = sx + (48 - w) / 2, y0 = sy + 36 - (i + 1) * h; r.rect(x0, y0, w, h, i % 2 ? shade(P.wall, 1.1) : shade(P.wall, .95)); r.rect(x0, y0 + h - 1, w, 1, shade(P.wall, .7)); for (let k = x0 + 3; k < x0 + w - 2; k += 5) r.rect(k, y0 + 2, 2, 3, shade(P.wall, .7)); }
    r.rect(sx + 19, sy + 1, 10, 3, '#f0c84a'); r.rect(sx + 23, sy - 3, 2, 4, '#f0c84a');
  });
}
export function palm(r, px, py, P, seed) { // swaying palm
  const w = Math.round(Math.sin(env.time * 1.5 + seed));
  r.rect(px + 7, py + 6, 3, 10, P.trunk); r.rect(px + 8, py + 9, 1, 1, '#0004'); r.rect(px + 8, py + 13, 1, 1, '#0004');
  r.rect(px + 1 + w, py + 3, 14, 3, P.leaf); r.rect(px + 3 + w, py + 1, 10, 2, shade(P.leaf, 1.2)); r.rect(px + w, py + 5, 3, 2, P.leaf); r.rect(px + 13 + w, py + 5, 3, 2, P.leaf); r.rect(px + 6, py + 6, 2, 2, '#7a4a1f'); r.rect(px + 9, py + 6, 2, 2, '#7a4a1f');
}
export function rice(r, px, py, x, y) { // paddy: stalks sway, with a bright water edge
  for (let i = 0; i < 4; i++) { const w = Math.sin(env.time * 2 + x * .7 + i); r.rect(px + 2 + i * 4 + w, py + 2, 1, 5, '#7fc050'); r.rect(px + 2 + i * 4 - w, py + 9, 1, 5, '#7fc050'); }
  r.rect(px, py + 15, TILE, 1, '#9ccf5a');
}
export function water(r, px, py, x, y, shallow) { const h = hash(x, y), o = (env.time * 8 + h) % 16; r.rect(px + h % 10, py + (o + 4) % 16, 5, 1, shallow ? '#fff' : '#8cc0e8'); r.rect(px + (h >> 3) % 8 + 4, py + (o + 11) % 16, 4, 1, shallow ? '#ffffffaa' : '#6aa6dc'); }
export function ground(r, px, py, x, y, P, waste) { // grass blades and the odd flower
  const h = hash(x, y); if (waste) { if (h % 5 < 2) { r.rect(px + 2 + h % 7, py + 4, 6, 1, P.speck); r.rect(px + 6, py + 5, 1, 5, P.speck); } return; }
  if (h % 4 === 0) { r.rect(px + h % 12 + 1, py + (h >> 3) % 12 + 2, 1, 2, shade(P.ground, .8)); r.rect(px + h % 12 + 3, py + (h >> 3) % 12 + 1, 1, 3, shade(P.ground, .8)); }
  if (h % 7 === 0) r.rect(px + (h >> 5) % 12 + 2, py + (h >> 7) % 12 + 2, 2, 2, '#f4f1e6');
}
export function kolamDoorstep(r, px, py) { // white kolam dots and a diamond on the path in front of a house
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.rect(px + 4 + i * 4, py + 4 + j * 4, 1, 1, '#fffaf0');
  for (let k = -6; k <= 6; k++) { const d = 6 - Math.abs(k); r.rect(px + 8 + k, py + 8 - d, 1, 1, '#fffaf0'); r.rect(px + 8 + k, py + 8 + d, 1, 1, '#fffaf0'); }
}
// People: 12x17 sprite standing on a 16x16 cell. o = { hair, skin, top, bot, shawl, border, bun, braid }
export function person(r, cx, cy, o, face, walk, time) {
  const fx = Math.sign(face.x), fy = Math.sign(face.y), sx = Math.round(cx) + 2, sy = Math.round(cy) - 1, lg = walk ? Math.floor(time * 8) % 2 : 0;
  r.rect(sx + 1, sy + 15, 10, 2, '#0004'); r.rect(sx + 3 + lg, sy + 13, 2, 3, o.skin); r.rect(sx + 7 - lg, sy + 13, 2, 3, o.skin); r.rect(sx + 2, sy + 7, 8, 6, o.top); r.rect(sx + 2, sy + 10, 8, 4, o.bot);
  r.rect(sx + 1, sy + 8, 1, 4, o.skin); r.rect(sx + 10, sy + 8, 1, 4, o.skin);
  if (o.border) { r.rect(sx + 2, sy + 13, 8, 1, o.border); r.rect(sx + 8, sy + 7, 2, 6, o.border); } if (o.shawl) r.rect(sx + 2, sy + 7, 2, 6, o.shawl);
  r.rect(sx + 3, sy + 1, 6, 6, o.skin); r.rect(sx + 3, sy, 6, 2, o.hair);
  if (fy < 0) r.rect(sx + 3, sy, 6, 6, o.hair); else { r.rect(sx + 4 + fx, sy + 4, 1, 1, '#1a0f08'); r.rect(sx + 7 + fx, sy + 4, 1, 1, '#1a0f08'); }
  if (o.bun) r.rect(sx + (fx > 0 ? 1 : fx < 0 ? 9 : 4), sy - 1, 3, 2, o.hair); if (o.braid) r.rect(sx + (fx > 0 ? 2 : 8), sy + 3, 2, 7, o.hair);
}
export const OUTFIT = {
  elder: { hair: '#ece8de', skin: '#7a4e33', top: '#f4efe4', bot: '#f4efe4', shawl: '#c9a227' }, grandmother: { hair: '#d8d4cc', skin: '#6e4630', top: '#2f7d5a', bot: '#2f7d5a', border: '#c0302d', bun: 1 },
  boy: { hair: '#2a1a12', skin: '#8a5a3b', top: '#e8b040', bot: '#f4efe4' }, girl: { hair: '#2a1a12', skin: '#8a5a3b', top: '#e8b040', bot: '#c0392b', braid: 1 },
};
export function horse(r, x, y) { // the clay guardian: a terracotta statue with a gold saddle cloth and a flame-orange mane
  const b = '#c0602d', d = '#8f3d1d';
  r.rect(x - 2, y + 15, 28, 2, '#0004'); r.rect(x + 2, y + 6, 3, 10, d); r.rect(x + 18, y + 6, 3, 10, d); r.rect(x + 6, y + 8, 3, 8, b); r.rect(x + 15, y + 8, 3, 8, b); r.rect(x, y - 1, 24, 10, b); r.rect(x, y + 2, 24, 2, '#f4efe4'); r.rect(x + 4, y - 2, 12, 2, '#e8a317');
  r.rect(x + 18, y - 11, 7, 13, b); r.rect(x + 21, y - 13, 6, 6, b); r.rect(x + 24, y - 9, 4, 3, b); r.rect(x + 22, y - 11, 1, 1, '#2a1a12'); r.rect(x + 18, y - 14, 2, 4, d); r.rect(x + 17, y - 8, 2, 8, '#f29a1f'); r.rect(x - 2, y, 3, 8, d);
}
// Festival item icons, drawn on a 16x16 cell with the origin at its top-left. Each is a few rectangles.
export function itemIcon(r, id, x, y) {
  const R = (a, b, w, h, c) => r.rect(x + a, y + b, w, h, c);
  switch (id) {
    case 'clay_pot': case 'water_pot': { const c = id === 'water_pot' ? '#3a78b8' : '#b5532c'; R(3, 5, 10, 9, c); R(4, 3, 8, 2, shade(c, .75)); R(2, 7, 12, 4, shade(c, 1.15)); R(3, 9, 10, 1, '#fffaf0'); break; }
    case 'sugarcane': for (let i = 0; i < 3; i++) { R(3 + i * 3, 1, 2, 14, i === 1 ? '#5e8a2a' : '#6b2d4f'); R(3 + i * 3, 5, 2, 1, '#c9d98a'); R(3 + i * 3, 10, 2, 1, '#c9d98a'); } R(1, 0, 4, 2, '#3f9636'); R(10, 0, 4, 2, '#3f9636'); break;
    case 'rice_flour': R(2, 9, 12, 5, '#8a5a2b'); R(3, 6, 10, 3, '#fffaf0'); R(5, 4, 6, 2, '#fffaf0'); break;
    case 'horn_paint': R(3, 7, 10, 7, '#8a5a2b'); R(4, 5, 8, 3, '#e03a4a'); R(6, 2, 4, 3, '#e03a4a'); break;
    case 'bell_garland': R(1, 3, 14, 1, '#3f9636'); for (let i = 0; i < 4; i++) { R(2 + i * 3, 4, 3, 4, '#f2c230'); R(3 + i * 3, 8, 1, 1, '#8a5a2b'); } break;
    case 'flower_wreath': for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; R(7 + Math.cos(a) * 5, 7 + Math.sin(a) * 5, 3, 3, ['#f06a8a', '#f2c230', '#fffaf0', '#e0603a'][i % 4]); } R(7, 7, 2, 2, '#3f9636'); break;
    case 'fishing_net': R(1, 3, 14, 10, '#7a8a98'); for (let i = 0; i < 4; i++) { R(2 + i * 4, 3, 1, 10, '#dce8ee'); R(1, 4 + i * 3, 14, 1, '#dce8ee'); } break;
    case 'conch_shell': R(3, 6, 10, 7, '#f0c0a0'); R(5, 3, 6, 4, '#f4d4b8'); R(11, 5, 3, 3, '#e8a888'); R(5, 8, 6, 1, '#e8a888'); R(6, 10, 4, 1, '#e8a888'); break;
    case 'boat_flags': R(7, 1, 2, 14, '#6b4a3a'); for (let i = 0; i < 3; i++) R(9, 2 + i * 4, 6, 3, ['#e0603a', '#f2c230', '#3a9ad8'][i]); break;
    case 'oil_lamp': R(3, 9, 10, 4, '#c9a24a'); R(5, 7, 6, 3, '#e0b84a'); R(11, 8, 3, 2, '#c9a24a'); R(7, 3, 2, 4, '#f2c230'); R(7, 2, 2, 2, '#fff6c0'); break;
    case 'ghee_jar': R(3, 5, 10, 9, '#e8d080'); R(4, 3, 8, 2, '#a08a3a'); R(3, 8, 10, 2, '#f4e8a0'); break;
    case 'cotton_wick': R(3, 7, 10, 6, '#fffaf0'); R(5, 4, 6, 4, '#fffaf0'); R(7, 2, 2, 3, '#e8e0d0'); R(2, 9, 2, 3, '#e8e0d0'); break;
    case 'parai_skin': R(2, 4, 12, 9, '#c8a070'); R(1, 6, 14, 5, '#e0c090'); R(4, 7, 8, 2, '#8a5a2b'); break;
    case 'rain_stone': R(4, 6, 8, 8, '#7aa0c8'); R(5, 5, 6, 2, '#9ac0e8'); R(6, 8, 2, 3, '#e8f4ff'); R(3, 1, 1, 3, '#8cc0e8'); R(12, 2, 1, 3, '#8cc0e8'); break;
    default: R(3, 3, 10, 10, '#f2c230');
  }
}
