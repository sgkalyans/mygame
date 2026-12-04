import { TILE } from '../renderer.js';
// Tile legend: . ground  , path  " paddy  ~ deep water  s shallow water (swim)  T tree  R rock  y thorn  f fence  h hut
//              G area gate  B boss gate  X road to the next land. Breakables ('b' bush, 'p' pot) become objects on ground.
export const SOLID = new Set(['T', 'f', 'h', 'G', 'B', '~', 'R', 'y']); // 's' and 'X' depend on abilities / the festival (see collision.js)
export const BREAKABLE = { b: 'bush', p: 'pot' };
// Per-land palettes: ground, speck, path, water, shallow, leaf, trunk, roof, rock, thorn, tree style.
export const PAL = {
  paddy: { ground: '#5f9e4a', speck: '#72b25a', path: '#d9b05a', water: '#3a78b8', shallow: '#7ec0e0', leaf: '#2f7a3a', trunk: '#6b4a3a', roof: '#e07a4a', wall: '#c0623a', rock: '#7a6a5a', thorn: '#3f6a2a', tree: 'leafy' },
  forest: { ground: '#3d7a3a', speck: '#4f9448', path: '#c0773a', water: '#3a78b8', shallow: '#7ec0e0', leaf: '#1f5a2a', trunk: '#8a5a3a', roof: '#b8913a', wall: '#a07a4a', rock: '#7a6a5a', thorn: '#2f5a2a', tree: 'teak' },
  coast: { ground: '#e8d9a0', speck: '#f4ecc0', path: '#d6c488', water: '#2f6fb0', shallow: '#7ec8e8', leaf: '#3a9a4a', trunk: '#a07a4a', roof: '#c8a060', wall: '#e0c890', rock: '#a89a88', thorn: '#5a8a3a', tree: 'palm' },
  hills: { ground: '#5f9a7a', speck: '#9ad8c8', path: '#8a8aa0', water: '#5a78c8', shallow: '#9ab8e8', leaf: '#2f7a6a', trunk: '#5a4a6a', roof: '#7a60b0', wall: '#8a8aa8', rock: '#6a6a88', thorn: '#4a6a5a', tree: 'pine' },
  waste: { ground: '#c89a5a', speck: '#a8743a', path: '#e0d0a8', water: '#3a78b8', shallow: '#7ec0e0', leaf: '#6a5a3a', trunk: '#5a4a2a', roof: '#a8683a', wall: '#8a5a3a', rock: '#8a5a3a', thorn: '#6a5a2a', tree: 'dead' },
};
export function drawTile(r, t, x, y, pal, open) {
  const px = x * TILE, py = y * TILE, P = pal || PAL.paddy;
  const base = { '.': P.ground, ',': P.path, '"': '#4f9a3c', '~': P.water, s: P.shallow, G: P.path, B: P.path, X: P.path, T: P.ground, R: P.ground, y: P.ground, f: P.ground, h: P.ground, b: P.ground, p: P.ground }[t];
  r.rect(px, py, TILE, TILE, base || '#000');
  const n = (x * 7 + y * 13) % 5;
  switch (t) {
    case '.':
      if (P === PAL.waste) { if (n < 2) { r.rect(px + 2 + n * 3, py + 4, 6, 1, P.speck); r.rect(px + 6, py + 5, 1, 5, P.speck); } }
      else if ((x + y) % 3 === 0) r.rect(px + 4, py + 5, 2, 2, P.speck);
      break;
    case ',': if (n === 0) r.rect(px + 5, py + 7, 3, 2, 'rgba(0,0,0,0.08)'); break;
    case '"': r.rect(px + 2, py + 3, 3, 5, '#7fc050'); r.rect(px + 9, py + 8, 3, 5, '#7fc050'); break;
    case '~': r.rect(px + 3, py + 6 + ((x + y) % 2) * 4, 8, 1, '#8cc0e8'); break;
    case 's': r.rect(px + 2, py + 4 + ((x + y) % 2) * 5, 5, 1, '#ffffff'); r.rect(px + 9, py + 9 - ((x + y) % 2) * 4, 4, 1, '#ffffff'); break;
    case 'T':
      if (P.tree === 'palm') { r.rect(px + 7, py + 6, 2, 10, P.trunk); r.rect(px + 1, py + 2, 14, 3, P.leaf); r.rect(px + 4, py, 8, 3, P.leaf); r.rect(px + 2, py + 5, 4, 2, P.leaf); r.rect(px + 10, py + 5, 4, 2, P.leaf); }
      else if (P.tree === 'pine') { r.rect(px + 7, py + 11, 2, 5, P.trunk); r.rect(px + 5, py + 7, 6, 5, P.leaf); r.rect(px + 3, py + 10, 10, 2, P.leaf); r.rect(px + 6, py + 2, 4, 6, P.leaf); }
      else if (P.tree === 'dead') { r.rect(px + 7, py + 3, 2, 13, P.trunk); r.rect(px + 3, py + 5, 5, 2, P.trunk); r.rect(px + 9, py + 8, 5, 2, P.trunk); r.rect(px + 3, py + 3, 2, 3, P.trunk); }
      else if (P.tree === 'teak') { r.rect(px + 6, py + 8, 4, 8, P.trunk); r.rect(px, py, 16, 11, P.leaf); r.rect(px + 2, py + 2, 5, 3, '#2f7a3a'); r.rect(px + 9, py + 4, 5, 3, '#2f7a3a'); }
      else { r.rect(px + 6, py + 9, 4, 7, P.trunk); r.rect(px + 1, py, 14, 11, P.leaf); r.rect(px + 4, py + 2, 4, 3, '#4aa050'); }
      break;
    case 'R': r.rect(px + 1, py + 2, 14, 13, P.rock); r.rect(px + 1, py + 2, 14, 3, 'rgba(255,255,255,0.18)'); r.rect(px + 9, py + 8, 5, 6, 'rgba(0,0,0,0.18)'); break;
    case 'y': r.rect(px + 2, py + 4, 12, 10, P.thorn); r.rect(px + 1, py + 6, 3, 2, P.thorn); r.rect(px + 5, py + 2, 2, 3, '#c8c0a0'); r.rect(px + 10, py + 3, 2, 3, '#c8c0a0'); r.rect(px + 7, py + 8, 2, 3, '#c8c0a0'); break;
    case 'f': r.rect(px, py + 5, TILE, 3, '#8a5a3a'); r.rect(px + 2, py + 2, 3, 12, '#6b4a3a'); r.rect(px + 11, py + 2, 3, 12, '#6b4a3a'); break;
    case 'h': r.rect(px, py, TILE, 3, P.roof); r.rect(px, py + 3, TILE, 1, 'rgba(0,0,0,0.3)'); r.rect(px, py + 4, TILE, 12, P.wall); r.rect(px + ((x * 5) % 2) * 6 + 3, py + 8, 4, 6, '#f0e0b0'); break;
    case 'G': case 'B': r.rect(px + 1, py, 3, TILE, '#8a5a3a'); r.rect(px + 12, py, 3, TILE, '#8a5a3a'); r.rect(px, py + 4, TILE, 3, '#c9a24a'); r.rect(px, py + 10, TILE, 3, '#c9a24a'); if (t === 'B') r.rect(px + 6, py + 6, 4, 4, '#c0392b'); break;
    case 'X':
      if (open) { r.rect(px + 5, py + 6, 6, 4, '#f2c230'); r.rect(px + 9, py + 4, 2, 8, '#f2c230'); }
      else { r.rect(px + 1, py, 3, TILE, '#8a5a3a'); r.rect(px + 12, py, 3, TILE, '#8a5a3a'); r.rect(px, py + 3, TILE, 3, '#6b4a3a'); r.rect(px + 4, py + 7, 8, 6, '#6a607a'); }
      break;
  }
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
// Festival items glow gold around their own colour; quest items (small=true) are plain.
export function drawItem(r, it, t, small) {
  const bob = Math.sin(t * 4) * 1.5;
  r.rect(it.x + 2, it.y + 14, 12, 2, '#0004');
  if (small) { r.rect(it.x + 4, it.y + 5 + bob, 8, 8, '#ffffff'); r.rect(it.x + 5, it.y + 6 + bob, 6, 6, it.color || '#aaa'); return; }
  r.rect(it.x + 3, it.y + 3 + bob, 10, 10, '#f2c230'); r.rect(it.x + 4, it.y + 4 + bob, 8, 8, it.color || '#aaa');
  if (Math.floor(t * 4) % 2) { r.rect(it.x + 1, it.y + 1 + bob, 2, 2, '#fff'); r.rect(it.x + 13, it.y + 11 + bob, 2, 2, '#fff'); }
}
