import { overlap } from './collision.js';
// Player attacks hit enemies once per swing; enemy contact hurts the player (with invincibility frames).
export function playerAttacks(scene, game) {
  const p = scene.player, box = p.strikeBox; if (!box) return;
  for (const t of [...scene.enemies, scene.boss]) {
    if (!t || t.dead || t.hitBy === p.swingId || !overlap(box, t.hurtBox())) continue;
    t.hitBy = p.swingId;
    const dx = t.x + 8 - (p.x + 8), dy = t.y + 8 - (p.y + 8), m = Math.hypot(dx, dy) || 1;
    if (t.damage(p.dmg, dx / m, dy / m, p.power, scene)) scene.spark(t.x + t.w / 2, t.y + t.h / 2);
  }
}
export function hurtPlayer(scene, game, dmg, sx, sy) {
  const p = scene.player; if (p.invuln > 0 || scene.respawnT) return;
  game.state.hearts = Math.max(0, game.state.hearts - dmg); p.hurt(sx, sy);
  if (game.state.hearts <= 0) scene.respawnT = 1.2;
}
// Does a hostile box touch the wanderer?
export const touchesPlayer = (scene, box) => overlap(box, scene.player.hurtBox);
