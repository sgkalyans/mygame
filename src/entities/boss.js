import { hurtPlayer, touchesPlayer } from '../systems/combat.js';
import { boxHitsSolid } from '../systems/collision.js';
import { TILE } from '../renderer.js';
// Grey Crow King (32x32): 3 patterns, each with a clear tell: Dive, Feather Volley, Charge.
const PATTERNS = ['dive', 'volley', 'charge'], TELL = { dive: 0.9, volley: 0.8, charge: 0.9 }, REC = { dive: 1.1, volley: 0.9, charge: 1.3 };
export class CrowKing {
  constructor(def) {
    this.x = def.x * TILE - 8; this.y = def.y * TILE - 8; this.w = 32; this.h = 32; this.maxHp = 20; this.hp = 20;
    this.state = 'sleep'; this.t = 0; this.flash = 0; this.hitBy = -1; this.dead = false; this.last = -1; this.target = null; this.dir = { x: 0, y: 0 }; this.fired = false;
  }
  get air() { return this.state === 'dive' && this.t > 0.0 && this.phase === 'fly'; }
  hurtBox() { return { x: this.x + 2, y: this.y + 4, w: 28, h: 26 }; }
  wake() { if (this.state === 'sleep') { this.state = 'intro'; this.t = 1.2; } }
  damage(n) { if (this.dead || this.state === 'sleep' || this.state === 'intro' || this.air) return false; this.hp -= n; this.flash = 0.15; if (this.hp <= 0) { this.dead = true; this.state = 'dead'; } return true; }
  pick(p) {
    let i; do i = Math.floor(Math.random() * 3); while (i === this.last); this.last = i;
    this.pattern = PATTERNS[i]; this.state = 'tell'; this.t = TELL[this.pattern]; this.phase = 'tell'; this.fired = false;
    this.target = { x: p.x + 8, y: p.y + 10 };
  }
  cx() { return this.x + 16; } cy() { return this.y + 16; }
  move(dx, dy, scene) {
    const nx = this.x + dx, ny = this.y + dy; let hit = false;
    if (!boxHitsSolid(scene, nx + 4, this.y + 6, 24, 24)) this.x = nx; else hit = true;
    if (!boxHitsSolid(scene, this.x + 4, ny + 6, 24, 24)) this.y = ny; else hit = true;
    return hit;
  }
  update(dt, scene, game) {
    if (this.dead || this.state === 'sleep') return;
    const p = scene.player; this.t -= dt; if (this.flash > 0) this.flash -= dt;
    if (this.state === 'intro') { if (this.t <= 0) this.pick(p); return; }
    if (this.state === 'rest') { if (this.t <= 0) this.pick(p); return; }
    if (this.state === 'tell') {
      if (this.t > 0.3) this.target = { x: p.x + 8, y: p.y + 10 }; // aim tracks the wanderer, then locks for the last 0.3 s
      if (this.t <= 0) { this.state = this.pattern; this.phase = 'go'; this.fired = false; this.runT = 0;
        if (this.pattern === 'dive') { this.phase = 'fly'; this.t = 0.45; this.from = { x: this.x, y: this.y }; }
        else if (this.pattern === 'charge') { const dx = this.target.x - this.cx(), dy = this.target.y - this.cy(), d = Math.hypot(dx, dy) || 1; this.dir = { x: dx / d, y: dy / d }; this.t = 0.8; }
        else this.t = 0.3; }
      return;
    }
    if (this.state === 'dive') {
      if (this.phase === 'fly') { // leap to the marked spot, invulnerable in the air
        const k = 1 - Math.max(0, this.t) / 0.45; this.x = this.from.x + (this.target.x - 16 - this.from.x) * k; this.y = this.from.y + (this.target.y - 16 - this.from.y) * k;
        if (this.t <= 0) { this.phase = 'land'; if (Math.hypot(p.x + 8 - this.cx(), p.y + 10 - this.cy()) < 30) hurtPlayer(scene, game, 1, this.cx(), this.cy()); scene.spark(this.cx(), this.cy() + 8); game.audio.sfx('thud'); game.renderer.shake(4, 0.3); this.state = 'rest'; this.t = REC.dive; }
      }
      return;
    }
    if (this.state === 'volley') {
      if (!this.fired) { this.fired = true; game.audio.sfx('whoosh'); const base = Math.atan2(this.target.y - this.cy(), this.target.x - this.cx());
        for (let i = -2; i <= 2; i++) { const a = base + i * 0.27; scene.projectiles.push({ x: this.cx() - 3, y: this.cy() - 3, vx: Math.cos(a) * 95, vy: Math.sin(a) * 95, life: 3 }); } }
      if (this.t <= 0) { this.state = 'rest'; this.t = REC.volley; }
      return;
    }
    if (this.state === 'charge') {
      const blocked = this.move(this.dir.x * 190 * dt, this.dir.y * 190 * dt, scene);
      if (touchesPlayer(scene, this.hurtBox())) hurtPlayer(scene, game, 1, this.cx(), this.cy());
      if (this.t <= 0 || blocked) { this.state = 'rest'; this.t = REC.charge; }
    }
  }
  draw(r, time) {
    const { x, y } = this, hit = this.flash > 0, c = hit ? '#fff' : '#5a5a68', air = this.air;
    if (this.state === 'tell' && this.pattern === 'dive' && this.target && Math.floor(this.t * 14) % 2) { // landing marker
      const m = this.target; r.rect(m.x - 14, m.y - 2, 28, 4, '#ff4040'); r.rect(m.x - 2, m.y - 14, 4, 28, '#ff4040');
    }
    if (this.state === 'tell' && this.pattern === 'charge' && this.target) { // charge lane
      const dx = this.target.x - this.cx(), dy = this.target.y - this.cy(), d = Math.hypot(dx, dy) || 1;
      for (let i = 1; i < 14; i++) if (i % 2) r.rect(this.cx() + dx / d * i * 14 - 2, this.cy() + dy / d * i * 14 - 2, 4, 4, '#ff4040');
    }
    r.rect(x + 4, y + (air ? 26 : 29), 24, 4, air ? '#0002' : '#0004');
    const oy = air ? -10 : 0, wing = this.state === 'tell' && this.pattern === 'volley' ? 8 : Math.floor(time * 6) % 2 ? 2 : 0;
    r.rect(x + 6, y + 8 + oy, 20, 18, c); r.rect(x + 20, y + 3 + oy, 10, 10, c); r.rect(x + 28, y + 7 + oy, 4, 3, '#e0a030'); r.rect(x + 25, y + 5 + oy, 2, 2, '#ff4040');
    r.rect(x - wing, y + 10 + oy, 8 + wing, 8, '#454552'); r.rect(x + 22, y + 14 + oy, 8 + wing, 8, '#454552');
    r.rect(x + 20, y + oy, 10, 4, '#f2c230'); r.rect(x + 21, y - 3 + oy, 2, 3, '#f2c230'); r.rect(x + 25, y - 3 + oy, 2, 3, '#f2c230'); r.rect(x + 28, y - 3 + oy, 2, 3, '#f2c230'); // crown
    if (this.state === 'tell' && this.pattern === 'volley' && Math.floor(this.t * 14) % 2) r.rect(x + 12, y - 8, 4, 8, '#ff4040');
  }
}
