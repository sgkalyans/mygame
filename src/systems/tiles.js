import { TILE } from '../renderer.js';
// Tile legend: . grass  , path  " paddy  ~ pond  T tree  f fence  h house  G area gate  B boss gate
// Breakables ('b' bush, 'p' pot) become objects on grass.
export const SOLID = new Set(['T', 'f', 'h', 'G', 'B', '~']);
export const BREAKABLE = { b: 'bush', p: 'pot' };
const BASE = { '.': '#5f9e4a', ',': '#d9b05a', '"': '#4f9a3c', '~': '#3a78b8', T: '#5f9e4a', f: '#5f9e4a', h: '#c0623a', G: '#d9b05a', B: '#d9b05a', b: '#5f9e4a', p: '#5f9e4a' };
export function drawTile(r, t, x, y) {
  const px = x * TILE, py = y * TILE;
  r.rect(px, py, TILE, TILE, BASE[t] || '#000');
  if (t === '.' && (x + y) % 3 === 0) r.rect(px + 4, py + 5, 2, 2, '#72b25a');
  else if (t === '"') { r.rect(px + 2, py + 3, 3, 5, '#7fc050'); r.rect(px + 9, py + 8, 3, 5, '#7fc050'); }
  else if (t === '~') r.rect(px + 3, py + 6 + ((x + y) % 2) * 4, 8, 1, '#8cc0e8');
  else if (t === 'T') { r.rect(px + 6, py + 9, 4, 7, '#6b4a3a'); r.rect(px + 1, py, 14, 11, '#2f7a3a'); r.rect(px + 4, py + 2, 4, 3, '#4aa050'); }
  else if (t === 'f') { r.rect(px, py + 5, TILE, 3, '#8a5a3a'); r.rect(px + 2, py + 2, 3, 12, '#6b4a3a'); r.rect(px + 11, py + 2, 3, 12, '#6b4a3a'); }
  else if (t === 'h') { r.rect(px, py, TILE, 3, '#e07a4a'); r.rect(px, py + 3, TILE, 1, '#8a3a1a'); r.rect(px + ((x * 5) % 2) * 6 + 3, py + 8, 4, 6, '#f0e0b0'); }
  else if (t === 'G' || t === 'B') { r.rect(px + 1, py, 3, TILE, '#8a5a3a'); r.rect(px + 12, py, 3, TILE, '#8a5a3a'); r.rect(px, py + 4, TILE, 3, '#c9a24a'); r.rect(px, py + 10, TILE, 3, '#c9a24a'); if (t === 'B') r.rect(px + 6, py + 6, 4, 4, '#c0392b'); }
}
export function drawObject(r, o) {
  if (o.kind === 'pot') { r.rect(o.x + 2, o.y + 4, 12, 11, '#c0623a'); r.rect(o.x + 4, o.y + 1, 8, 4, '#d9784a'); r.rect(o.x + 3, o.y + 7, 10, 1, '#f0c060'); }
  else { r.rect(o.x + 1, o.y + 4, 14, 11, '#3f8a3a'); r.rect(o.x + 4, o.y + 2, 8, 6, '#58a84c'); }
}
export function drawPickup(r, p, t) {
  const bob = Math.sin(t * 6 + p.x) * 1.5;
  if (p.kind === 'coin') { r.rect(p.x + 5, p.y + 5 + bob, 6, 6, '#f2c230'); r.rect(p.x + 6, p.y + 6 + bob, 2, 2, '#fff2a0'); }
  else { r.rect(p.x + 4, p.y + 5 + bob, 3, 3, '#e03a4a'); r.rect(p.x + 9, p.y + 5 + bob, 3, 3, '#e03a4a'); r.rect(p.x + 4, p.y + 8 + bob, 8, 3, '#e03a4a'); r.rect(p.x + 6, p.y + 11 + bob, 4, 2, '#e03a4a'); }
}
export function drawItem(r, it, t) {
  const bob = Math.sin(t * 4) * 1.5, c = { clay_pot: '#c0623a', sugarcane: '#7fc050', rice_flour: '#f4f0e0' }[it.id];
  r.rect(it.x + 2, it.y + 14, 12, 2, '#0004');
  r.rect(it.x + 3, it.y + 3 + bob, 10, 10, '#f2c230'); r.rect(it.x + 4, it.y + 4 + bob, 8, 8, c);
  if (Math.floor(t * 4) % 2) { r.rect(it.x + 1, it.y + 1 + bob, 2, 2, '#fff'); r.rect(it.x + 13, it.y + 11 + bob, 2, 2, '#fff'); }
}
