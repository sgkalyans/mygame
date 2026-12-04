import { TILE } from '../renderer.js';
// Tile-based collision for walls and water; box overlap for entities.
export function isSolid(scene, px, py) {
  const m = scene.map, x = Math.floor(px / TILE), y = Math.floor(py / TILE);
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return true;
  const t = scene.tiles[y][x];
  if (t === '#' || t === '~') return true;
  return scene.pots.some(p => px >= p.x && px < p.x + 12 && py >= p.y && py < p.y + 12);
}
export function boxHitsSolid(scene, x, y, w, h) {
  return isSolid(scene, x, y) || isSolid(scene, x + w - 1, y) || isSolid(scene, x, y + h - 1) || isSolid(scene, x + w - 1, y + h - 1);
}
export const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
