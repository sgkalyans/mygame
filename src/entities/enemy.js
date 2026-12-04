import { boxHitsSolid } from '../systems/collision.js';
import { hurtPlayer, touchesPlayer } from '../systems/combat.js';
// Gloom Imp: chases. Dust Bat: swoops in a wobbling line. Grey Crow: perches, shows a tell, then dives.
const DEF = { imp: { hp: 2, speed: 40 }, bat: { hp: 1, speed: 62 }, crow: { hp: 2, speed: 150 } };
export class Enemy {
  constructor(def, tile, bonus = 0) {
    this.kind = def.kind; this.x = def.x * tile; this.y = def.y * tile; this.w = 16; this.h = 16; this.hp = DEF[def.kind].hp + bonus;
    this.state = 'idle'; this.t = 0; this.kx = 0; this.ky = 0; this.flash = 0; this.hitBy = -1; this.dead = false; this.dir = { x: 0, y: 0 }; this.seed = Math.random() * 6; this.age = 0;
  }
  hurtBox() { return { x: this.x + 2, y: this.y + 3, w: 12, h: 12 }; }
  damage(n, dx, dy, power) { this.hp -= n; this.flash = 0.15; this.kx = dx * power * 2; this.ky = dy * power * 2; if (this.state === 'dive') this.state = 'recover', this.t = 0.8; if (this.hp <= 0) this.dead = true; return true; }
  move(dx, dy, scene) {
    const nx = this.x + dx, ny = this.y + dy; let hit = false;
    if (!boxHitsSolid(scene, nx + 3, this.y + 4, 10, 11)) this.x = nx; else hit = true;
    if (!boxHitsSolid(scene, this.x + 3, ny + 4, 10, 11)) this.y = ny; else hit = true;
    return hit;
  }
  update(dt, scene, game) {
    this.t -= dt; this.age += dt; if (this.flash > 0) this.flash -= dt;
    const p = scene.player, dx = p.x - this.x, dy = p.y - this.y, d = Math.hypot(dx, dy) || 1;
    const k = Math.hypot(this.kx, this.ky);
    if (k > 8) { this.move(this.kx * dt, this.ky * dt, scene); const f = Math.max(0, k - 600 * dt) / k; this.kx *= f; this.ky *= f; return; }
    if (this.kind === 'imp') {
      if (d < 90 && d > 4) this.move(dx / d * DEF.imp.speed * dt, dy / d * DEF.imp.speed * dt, scene);
    } else if (this.kind === 'bat') {
      if (d < 110 && d > 4) { const w = Math.sin(this.age * 6 + this.seed) * 55, s = DEF.bat.speed; this.move((dx / d * s - dy / d * w) * dt, (dy / d * s + dx / d * w) * dt, scene); }
    } else {
      if (this.state === 'idle') { if (d < 100) { this.state = 'tell'; this.t = 0.55; } }
      else if (this.state === 'tell') { if (this.t <= 0) { this.state = 'dive'; this.t = 0.45; this.dir = { x: dx / d, y: dy / d }; } }
      else if (this.state === 'dive') {
        const blocked = this.move(this.dir.x * DEF.crow.speed * dt, this.dir.y * DEF.crow.speed * dt, scene);
        if (touchesPlayer(scene, this.hurtBox())) hurtPlayer(scene, game, 1, this.x + 8, this.y + 8);
        if (this.t <= 0 || blocked) { this.state = 'recover'; this.t = 1.0; }
      } else if (this.state === 'recover' && this.t <= 0) this.state = 'idle';
      return;
    }
    if (touchesPlayer(scene, this.hurtBox())) hurtPlayer(scene, game, 1, this.x + 8, this.y + 8);
  }
  draw(r, time) {
    const { x, y } = this, hit = this.flash > 0, wob = Math.sin(time * 5 + this.seed) * 1;
    r.rect(x + 3, y + 14, 10, 2, '#0004');
    if (this.kind === 'imp') { // grey imp with little horns and pale eyes
      const c = hit ? '#fffaf0' : '#6e6a78', sx = x + 8, sy = y + 15, w = Math.round(wob);
      r.rect(sx - 5, sy - 10 + w, 10, 9, c); r.rect(sx - 6, sy - 8 + w, 12, 5, c); r.rect(sx - 4, sy - 12 + w, 2, 2, c); r.rect(sx + 2, sy - 13 + w, 2, 3, c);
      r.rect(sx - 3, sy - 7 + w, 2, 2, '#f6f0dc'); r.rect(sx + 1, sy - 7 + w, 2, 2, '#f6f0dc'); r.rect(sx - 2, sy - 6 + w, 1, 1, '#1a1020'); r.rect(sx + 2, sy - 6 + w, 1, 1, '#1a1020');
    } else if (this.kind === 'bat') {
      if (d < 110 && d > 4) { const w = Math.sin(this.age * 6 + this.seed) * 55, s = DEF.bat.speed; this.move((dx / d * s - dy / d * w) * dt, (dy / d * s + dx / d * w) * dt, scene); }
    } else {
      if (this.state === 'idle') { if (d < 100) { this.state = 'tell'; this.t = 0.55; } }
      else if (this.state === 'tell') { if (this.t <= 0) { this.state = 'dive'; this.t = 0.45; this.dir = { x: dx / d, y: dy / d }; } }
      else if (this.state === 'dive') {
        const blocked = this.move(this.dir.x * DEF.crow.speed * dt, this.dir.y * DEF.crow.speed * dt, scene);
        if (touchesPlayer(scene, this.hurtBox())) hurtPlayer(scene, game, 1, this.x + 8, this.y + 8);
        if (this.t <= 0 || blocked) { this.state = 'recover'; this.t = 1.0; }
      } else if (this.state === 'recover' && this.t <= 0) this.state = 'idle';
      return;
    }
    if (touchesPlayer(scene, this.hurtBox())) hurtPlayer(scene, game, 1, this.x + 8, this.y + 8);
  }
  draw(r, time) {
    const { x, y } = this, hit = this.flash > 0, wob = Math.sin(time * 5 + this.seed) * 1;
    r.rect(x + 3, y + 14, 10, 2, '#0004');
    if (this.kind === 'imp') {
      const c = hit ? '#fff' : '#8a8a96';
      r.rect(x + 3, y + 5 + wob, 10, 9, c); r.rect(x + 2, y + 2 + wob, 3, 4, c); r.rect(x + 11, y + 2 + wob, 3, 4, c);
      r.rect(x + 5, y + 8 + wob, 2, 2, '#e03a4a'); r.rect(x + 9, y + 8 + wob, 2, 2, '#e03a4a');
    } else if (this.kind === 'bat') {
      const c = hit ? '#fff' : '#5a5668', fl = Math.floor(time * 12 + this.seed) % 2 ? 3 : 0;
      r.rect(x + 5, y + 5 + wob, 6, 7, c); r.rect(x - 1, y + 3 + fl + wob, 7, 4, '#444050'); r.rect(x + 10, y + 3 + fl + wob, 7, 4, '#444050'); r.rect(x + 6, y + 7 + wob, 1, 1, '#ff5050'); r.rect(x + 9, y + 7 + wob, 1, 1, '#ff5050');
    } else {
      const c = hit ? '#fff' : '#6a6a78', flap = Math.floor(time * 8) % 2 ? 2 : 0;
      r.rect(x + 4, y + 5, 9, 8, c); r.rect(x + 11, y + 3, 4, 4, c); r.rect(x + 14, y + 5, 2, 2, '#e0a030'); r.rect(x + 12, y + 4, 1, 1, '#fff');
      r.rect(x, y + 3 + flap, 6, 4, '#555566'); r.rect(x + 7, y + 3 - flap, 6, 3, '#555566');
      if (this.state === 'tell' && Math.floor(this.t * 20) % 2) r.rect(x + 6, y - 6, 3, 6, '#ff4040'); // "!" tell
    }
  }
}
