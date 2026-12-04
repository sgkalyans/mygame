import { overlap } from './collision.js';
// Player attacks hit enemies once per swing; enemy contact hurts the player (with invincibility frames).
export function playerAttacks(scene, game) {
  const p = scene.player, box = p.strikeBox; if (!box) return;
  for (const t of [...scene.enemies, scene.boss]) {
    if (!t || t.dead || t.hitBy === p.swingId || !overlap(box, t.hurtBox())) continue;
    t.hitBy = p.swingId;
    const dx = t.x + 8 - (p.x + 8), dy = t.y + 8 - (p.y + 8), m = Math.hypot(dx, dy) || 1;
    const bonus = p.beatBonus ? 1 : 0; // rhythm bonus: swing started on the drum beat
    if (t.damage(p.dmg + bonus, dx / m, dy / m, p.power, scene)) { scene.spark(t.x + t.w / 2, t.y + t.h / 2, bonus ? '#f2c230' : '#fff'); game.audio.sfx('hit'); if (p.combo === 3 || bonus) game.renderer.shake(1.5, 0.12); }
  }
}
export function hurtPlayer(scene, game, dmg, sx, sy) {
  const p = scene.player; if (p.invuln > 0 || scene.respawnT) return;
  game.state.hearts = Math.max(0, game.state.hearts - dmg); p.hurt(sx, sy); game.audio.sfx('hurt'); game.renderer.shake(3, 0.25);
  if (game.state.hearts <= 0) scene.respawnT = 1.2;
}
// Does a hostile box touch the wanderer?
export const touchesPlayer = (scene, box) => overlap(box, scene.player.hurtBox);
