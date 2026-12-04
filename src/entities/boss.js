import { hurtPlayer, touchesPlayer } from '../systems/combat.js';
import { boxHitsSolid } from '../systems/collision.js';
import { Enemy } from './enemy.js';
import { TILE } from '../renderer.js';
// Land bosses (32x32). Every attack has a clear tell. Patterns: dive (leap to a marked spot), volley (aimed fan),
// ring (burst in all directions), charge (rush along a marked lane), summon (calls imps).
const BASE_TELL = { dive: 0.9, volley: 0.8, ring: 0.9, charge: 0.9, summon: 0.9 }, BASE_REST = { dive: 1.1, volley: 0.9, ring: 1.0, charge: 1.3, summon: 1.2 };
export const BOSSES = {
  crow:    { hp: 20, pats: ['dive', 'volley', 'charge'], vol: { n: 5, spread: 0.27, speed: 95 }, ring: { n: 10, speed: 80 }, charge: { speed: 190, t: 0.8 } },
  tiger:   { hp: 26, pats: ['dive', 'ring', 'charge'], vol: { n: 5, spread: 0.27, speed: 100 }, ring: { n: 10, speed: 85 }, charge: { speed: 230, t: 0.7 } },
  crab:    { hp: 30, pats: ['dive', 'volley', 'charge'], vol: { n: 7, spread: 0.22, speed: 85 }, ring: { n: 10, speed: 80 }, charge: { speed: 150, t: 1.0 } },
  serpent: { hp: 34, pats: ['charge', 'ring', 'volley'], vol: { n: 3, spread: 0.5, speed: 115 }, ring: { n: 12, speed: 75 }, charge: { speed: 215, t: 0.8 } },
  gloom:   { hp: 44, pats: ['dive', 'ring', 'charge', 'summon'], vol: { n: 7, spread: 0.24, speed: 105 }, ring: { n: 14, speed: 85 }, charge: { speed: 220, t: 0.8 } },
};
export class Boss {
  constructor(def) {
    this.kind = def.kind; this.cfg = BOSSES[def.kind]; this.x = def.x * TILE - 8; this.y = def.y * TILE - 8; this.w = 32; this.h = 32; this.maxHp = this.cfg.hp; this.hp = this.maxHp;
    this.state = 'sleep'; this.t = 0; this.flash = 0; this.hitBy = -1; this.dead = false; this.last = -1; this.target = null; this.dir = { x: 0, y: 0 }; this.fired = false; this.pattern = '';
  }
  get enraged() { return this.hp <= this.maxHp / 2; } // faster below half health
  get air() { return this.state === 'dive' && this.phase === 'fly'; }
  hurtBox() { return { x: this.x + 2, y: this.y + 4, w: 28, h: 26 }; }
  wake() { if (this.state === 'sleep') { this.state = 'intro'; this.t = 1.2; } }
  damage(n) { if (this.dead || this.state === 'sleep' || this.state === 'intro' || this.air) return false; this.hp -= n; this.flash = 0.15; if (this.hp <= 0) { this.dead = true; this.state = 'dead'; } return true; }
  pick(p) {
    const pats = this.cfg.pats; let i; do i = Math.floor(Math.random() * pats.length); while (i === this.last && pats.length > 1); this.last = i;
    this.pattern = pats[i]; this.state = 'tell'; this.t = BASE_TELL[this.pattern] * (this.enraged ? 0.8 : 1); this.phase = 'tell'; this.fired = false; this.target = { x: p.x + 8, y: p.y + 10 };
  }
  rest() { this.state = 'rest'; this.t = BASE_REST[this.pattern] * (this.enraged ? 0.8 : 1); }
  cx() { return this.x + 16; } cy() { return this.y + 16; }
  move(dx, dy, scene) {
    const nx = this.x + dx, ny = this.y + dy; let hit = false;
    if (!boxHitsSolid(scene, nx + 4, this.y + 6, 24, 24)) this.x = nx; else hit = true;
    if (!boxHitsSolid(scene, this.x + 4, ny + 6, 24, 24)) this.y = ny; else hit = true;
    return hit;
  }
  shoot(scene, ang, speed) { scene.projectiles.push({ x: this.cx() - 3, y: this.cy() - 3, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, life: 3 }); }
  update(dt, scene, game) {
    if (this.dead || this.state === 'sleep') return;
    const p = scene.player, c = this.cfg; this.t -= dt; if (this.flash > 0) this.flash -= dt;
    if (this.state === 'intro' || this.state === 'rest') { if (this.t <= 0) this.pick(p); return; }
    if (this.state === 'tell') {
      if (this.t > 0.3) this.target = { x: p.x + 8, y: p.y + 10 }; // aim tracks the wanderer, then locks for the last 0.3 s
      if (this.t <= 0) {
        this.state = this.pattern; this.phase = 'go'; this.fired = false;
        if (this.pattern === 'dive') { this.phase = 'fly'; this.t = 0.45; this.from = { x: this.x, y: this.y }; }
        else if (this.pattern === 'charge') { const dx = this.target.x - this.cx(), dy = this.target.y - this.cy(), d = Math.hypot(dx, dy) || 1; this.dir = { x: dx / d, y: dy / d }; this.t = c.charge.t; }
        else this.t = 0.3;
      }
      return;
    }
    if (this.state === 'dive') {
      if (this.phase === 'fly') { // leap to the marked spot, invulnerable in the air
        const k = 1 - Math.max(0, this.t) / 0.45; this.x = this.from.x + (this.target.x - 16 - this.from.x) * k; this.y = this.from.y + (this.target.y - 16 - this.from.y) * k;
        if (this.t <= 0) { this.phase = 'land'; if (Math.hypot(p.x + 8 - this.cx(), p.y + 10 - this.cy()) < 30) hurtPlayer(scene, game, 1, this.cx(), this.cy()); scene.spark(this.cx(), this.cy() + 8); game.audio.sfx('thud'); game.renderer.shake(4, 0.3); this.rest(); }
      }
      return;
    }
    if (this.state === 'volley') {
      if (!this.fired) { this.fired = true; game.audio.sfx('whoosh'); const base = Math.atan2(this.target.y - this.cy(), this.target.x - this.cx()), n = c.vol.n + (this.enraged ? 2 : 0), h = (n - 1) / 2;
        for (let i = 0; i < n; i++) this.shoot(scene, base + (i - h) * c.vol.spread, c.vol.speed); }
      if (this.t <= 0) this.rest(); return;
    }
    if (this.state === 'ring') {
      if (!this.fired) { this.fired = true; game.audio.sfx('whoosh'); const n = c.ring.n + (this.enraged ? 4 : 0), o = Math.random() * 6; for (let i = 0; i < n; i++) this.shoot(scene, o + i / n * Math.PI * 2, c.ring.speed); }
      if (this.t <= 0) this.rest(); return;
    }
    if (this.state === 'summon') {
      if (!this.fired) { this.fired = true; game.audio.sfx('conch'); if (scene.enemies.length < 7) for (const dx of [-1, 1]) scene.enemies.push(Object.assign(new Enemy({ kind: 'imp', x: 0, y: 0 }, TILE), { x: this.cx() + dx * 28 - 8, y: this.cy() + 20, id: -1 })); }
      if (this.t <= 0) this.rest(); return;
    }
    if (this.state === 'charge') {
      const blocked = this.move(this.dir.x * c.charge.speed * dt, this.dir.y * c.charge.speed * dt, scene);
      if (touchesPlayer(scene, this.hurtBox())) hurtPlayer(scene, game, 1, this.cx(), this.cy());
      if (this.t <= 0 || blocked) this.rest();
    }
  }
  draw(r, time) {
    const { x, y } = this, hit = this.flash > 0, air = this.air, oy = air ? -10 : 0, tell = this.state === 'tell';
    if (tell && this.pattern === 'dive' && this.target && Math.floor(this.t * 14) % 2) { const m = this.target; r.rect(m.x - 14, m.y - 2, 28, 4, '#ff4040'); r.rect(m.x - 2, m.y - 14, 4, 28, '#ff4040'); } // landing marker
    if (tell && this.pattern === 'charge' && this.target) { // charge lane
      const dx = this.target.x - this.cx(), dy = this.target.y - this.cy(), d = Math.hypot(dx, dy) || 1;
      for (let i = 1; i < 14; i++) if (i % 2) r.rect(this.cx() + dx / d * i * 14 - 2, this.cy() + dy / d * i * 14 - 2, 4, 4, '#ff4040');
    }
    if (tell && this.pattern === 'ring') { const k = (0.9 - this.t) * 40; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; r.rect(this.cx() + Math.cos(a) * k - 1, this.cy() + Math.sin(a) * k - 1, 3, 3, '#ff4040'); } }
    if (tell && (this.pattern === 'volley' || this.pattern === 'summon') && Math.floor(this.t * 14) % 2) r.rect(x + 12, y - 8, 4, 8, '#ff4040'); // "!" tell
    r.rect(x + 4, y + (air ? 26 : 29), 24, 4, air ? '#0002' : '#0004');
    ({ crow: this.drawCrow, tiger: this.drawTiger, crab: this.drawCrab, serpent: this.drawSerpent, gloom: this.drawGloom })[this.kind].call(this, r, time, hit, oy);
  }
  drawCrow(r, time, hit, oy) {
    const { x, y } = this, c = hit ? '#fff' : '#5a5a68', wing = this.state === 'tell' && this.pattern === 'volley' ? 8 : Math.floor(time * 6) % 2 ? 2 : 0;
    r.rect(x + 6, y + 8 + oy, 20, 18, c); r.rect(x + 20, y + 3 + oy, 10, 10, c); r.rect(x + 28, y + 7 + oy, 4, 3, '#e0a030'); r.rect(x + 25, y + 5 + oy, 2, 2, '#ff4040');
    r.rect(x - wing, y + 10 + oy, 8 + wing, 8, '#454552'); r.rect(x + 22, y + 14 + oy, 8 + wing, 8, '#454552');
    r.rect(x + 20, y + oy, 10, 4, '#f2c230'); for (const dx of [21, 25, 28]) r.rect(x + dx, y - 3 + oy, 2, 3, '#f2c230'); // crown
  }
  drawTiger(r, time, hit, oy) {
    const { x, y } = this, c = hit ? '#fff' : '#c8782a', k = '#2a1a10', lg = Math.floor(time * 8) % 2 ? 2 : 0;
    r.rect(x + 3, y + 10 + oy, 22, 13, c); r.rect(x + 22, y + 6 + oy, 9, 10, c); r.rect(x + 23, y + 4 + oy, 3, 3, c); r.rect(x + 28, y + 4 + oy, 3, 3, c); r.rect(x + 29, y + 9 + oy, 2, 2, '#ff4040'); r.rect(x + 26, y + 13 + oy, 5, 2, '#f4e0c0');
    r.rect(x + 7, y + 10 + oy, 2, 13, k); r.rect(x + 13, y + 10 + oy, 2, 13, k); r.rect(x + 19, y + 10 + oy, 2, 13, k); r.rect(x - 4, y + 8 + oy, 8, 3, c); r.rect(x - 4, y + 8 + oy, 2, 3, k);
    r.rect(x + 4, y + 23 + oy, 4, 6 + lg, c); r.rect(x + 20, y + 23 + oy, 4, 6 + (2 - lg), c);
    if (this.state === 'tell' && this.pattern === 'ring') r.rect(x + 26, y + 11 + oy, 5, 3, '#fff'); // roaring mouth
  }
  drawCrab(r, time, hit, oy) {
    const { x, y } = this, c = hit ? '#fff' : '#8a5a5a', sh = hit ? '#fff' : '#6a6a78', up = this.state === 'tell' ? 6 : Math.floor(time * 4) % 2 ? 2 : 0;
    r.rect(x + 4, y + 12 + oy, 24, 14, sh); r.rect(x + 6, y + 10 + oy, 20, 4, c); r.rect(x + 8, y + 14 + oy, 5, 4, '#8a8a98');
    r.rect(x - 4, y + 4 - up + oy, 9, 10, c); r.rect(x - 4, y + 4 - up + oy, 9, 3, '#3a2a2a'); r.rect(x + 27, y + 4 - up + oy, 9, 10, c); r.rect(x + 27, y + 4 - up + oy, 9, 3, '#3a2a2a');
    r.rect(x + 9, y + 6 + oy, 2, 5, c); r.rect(x + 21, y + 6 + oy, 2, 5, c); r.rect(x + 8, y + 4 + oy, 4, 3, '#fff'); r.rect(x + 20, y + 4 + oy, 4, 3, '#fff'); r.rect(x + 9, y + 5 + oy, 2, 2, '#ff4040'); r.rect(x + 21, y + 5 + oy, 2, 2, '#ff4040');
    for (let i = 0; i < 3; i++) { r.rect(x + 1 - i * 2, y + 24 + i * 2 + oy, 4, 2, c); r.rect(x + 27 + i * 2, y + 24 + i * 2 + oy, 4, 2, c); }
  }
  drawSerpent(r, time, hit, oy) {
    const { x, y } = this, c = hit ? '#fff' : '#7a60b0', d = hit ? '#fff' : '#4a4a6a';
    for (let i = 5; i >= 0; i--) { const wx = x + 2 + i * 4 + Math.sin(time * 3 + i) * 3, wy = y + 14 + Math.sin(time * 2 + i * 0.9) * 6 + oy; r.rect(wx, wy, 9, 9 - i * 0.4, i % 2 ? c : d); }
    r.rect(x + 22, y + 6 + oy, 10, 9, c); r.rect(x + 28, y + 8 + oy, 2, 2, '#ffe040'); r.rect(x + 31, y + 11 + oy, 3, 1, '#e03a4a');
    if (Math.floor(time * 3) % 2) { r.rect(x + 2, y + 2 + oy, 6, 3, 'rgba(255,255,255,0.35)'); r.rect(x + 14, y + 26 + oy, 8, 3, 'rgba(255,255,255,0.3)'); } // mist puffs
  }
  drawGloom(r, time, hit, oy) {
    const { x, y } = this, c = hit ? '#fff' : '#4a4658', dk = hit ? '#fff' : '#2a2634', cx = x + 16, cy = y + 16 + oy;
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + time * 1.5, rad = 11 + Math.sin(time * 3 + i * 2) * 3; r.rect(cx + Math.cos(a) * rad - 6, cy + Math.sin(a) * rad - 5, 12, 10, i % 2 ? c : dk); }
    r.rect(cx - 9, cy - 8, 18, 16, dk); r.rect(cx - 6, cy - 4, 4, 4, '#ff4040'); r.rect(cx + 2, cy - 4, 4, 4, '#ff4040'); r.rect(cx - 6, cy + 3, 12, 2, '#8a8a96');
    for (let i = 0; i < 5; i++) r.rect(x + ((i * 37 + Math.floor(time * 20)) % 32), y + ((i * 53 + Math.floor(time * 14)) % 32) + oy, 2, 2, '#c8c0a0'); // drifting dust
  }
}
