import { store } from './settings.js';
// 3 save slots in localStorage. A save holds the game state, player position, and which enemies/breakables remain.
const KEY = n => 'fiveLands.save.' + n;
export const SLOTS = 3;
export const readSlot = n => store.get(KEY(n));
export const writeSlot = (n, data) => store.set(KEY(n), data);
export function snapshot(game, world) {
  return { v: 1, savedAt: Date.now(), playTime: game.playTime, lands: game.state.landsRestored, state: game.state,
    player: { x: world.player.x, y: world.player.y }, enemies: world.enemies.map(e => e.id), objects: world.objects.map(o => o.id) };
}
export const fmtTime = s => { const m = Math.floor(s / 60); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
