import { TILE } from '../renderer.js';
import { isSolid } from './collision.js';
import { hurtPlayer, touchesPlayer } from './combat.js';
import { Boss } from '../entities/boss.js';
// Enemies, the land boss fight, feathers/bubbles (projectiles) and effects, run once per world update.
export function fight(w, dt, game) {
  const p = w.player, st = game.state, b = w.boss, a = w.map.arena;
  for (const e of w.enemies) e.update(dt, w, game);
  for (const e of w.enemies) if (e.dead) { w.drop(e.x + 8, e.y + 8, game); game.audio.sfx('pop'); }
  w.enemies = w.enemies.filter(e => !e.dead);
  const tx = Math.floor((p.x + 8) / TILE), ty = Math.floor((p.y + 10) / TILE);
  if (!st.bossStarted && !st.bossDefeated && tx >= a.start.x0 && tx <= a.start.x1 && ty >= a.start.y0 && ty <= a.start.y1) { // entering the arena starts the fight; the gate shuts behind
    st.bossStarted = true; b.wake(); game.audio.sfx('conch'); for (const { x, y } of a.gate) w.tiles[y][x] = 'B';
  }
  b.update(dt, w, game);
  if (st.bossStarted && !b.dead && !w.bossHeart && b.hp <= b.maxHp / 2) { w.bossHeart = true; w.pickups.push({ x: w.map.boss.x * TILE - 8, y: w.map.boss.y * TILE + 24, kind: 'heart' }); } // mid-fight help
  if (b.dead && !st.bossDefeated) {
    st.bossDefeated = true; w.openGates('B'); game.audio.sfx('chime');
    for (let i = 0; i < 3; i++) w.pickups.push({ x: b.x + i * 12, y: b.y + 30, kind: 'heart' });
    for (let i = 0; i < 4; i++) w.pickups.push({ x: b.x + i * 8, y: b.y + 38, kind: 'coin' });
    w.say(game, null, w.T.boss.down);
  }
  for (const f of w.projectiles) {
    f.x += f.vx * dt; f.y += f.vy * dt; f.life -= dt;
    if (isSolid(w, f.x + 3, f.y + 3)) f.life = 0;
    else if (touchesPlayer(w, { x: f.x, y: f.y, w: 6, h: 6 })) { hurtPlayer(w, game, 1, f.x, f.y); f.life = 0; }
  }
  w.projectiles = w.projectiles.filter(f => f.life > 0);
  for (const f of w.fx) f.t -= dt; w.fx = w.fx.filter(f => f.t > 0);
}
export function respawn(w, game) {
  const st = game.state, s = w.map.spawn, p = w.player;
  st.hearts = st.maxHearts; p.x = s.x * TILE; p.y = s.y * TILE; p.invuln = 1.5; p.kx = p.ky = 0;
  w.projectiles = []; w.bossHeart = false;
  if (st.bossStarted && !st.bossDefeated) { st.bossStarted = false; w.boss = new Boss(w.map.boss); w.enemies = w.enemies.filter(e => e.id >= 0); w.openGates('B'); }
  w.say(game, null, game.text.ui.defeat);
}
