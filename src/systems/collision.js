import { TILE } from '../renderer.js';
import { SOLID } from './tiles.js';
// Tile-based collision for walls and water; box overlap for entities.
export function isSolid(scene, px, py) {
  const m = scene.map, x = Math.floor(px / TILE), y = Math.floor(py / TILE);
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return true;
  const t = scene.tiles[y][x];
  if (SOLID.has(t)) return true;
  if (t === 's' && !scene.abilities?.swim) return true; // shallow water needs the swim ability
  if (t === 'X' && !scene.roadOpen) return true;          // the road to the next land opens with the festival
  if (scene.npcs.some(n => px >= n.x + 3 && px < n.x + 13 && py >= n.y + 4 && py < n.y + 15)) return true;
  return scene.objects.some(o => px >= o.x + 2 && px < o.x + 14 && py >= o.y + 2 && py < o.y + 15);
}
export function boxHitsSolid(scene, x, y, w, h) {
  return isSolid(scene, x, y) || isSolid(scene, x + w - 1, y) || isSolid(scene, x, y + h - 1) || isSolid(scene, x + w - 1, y + h - 1);
}
export const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
