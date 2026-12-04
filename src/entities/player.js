import { boxHitsSolid } from '../systems/collision.js';
const SPEED = 90; // px/s (spec)
const DASH_SPEED = 240, DASH_TIME = 0.2, DASH_CD = 1.0, SWING = 0.18, COMBO_WINDOW = 0.5, SPIN_HOLD = 0.6, SPIN_TIME = 0.3;
// Silambam stick fighting: strike, 3-hit combo (3rd = 2 damage + knockback), spin (hold, release; unlocked after land 1).
export class Player {
  constructor(x, y) {
    this.x = x; this.y = y; this.w = 10; this.h = 10; this.ox = 3; this.oy = 6; this.face = { x: 0, y: 1 };
    this.look = 'boy'; this.dashT = 0; this.dashCd = 0; this.dir = { x: 0, y: 1 }; this.trail = []; this.inWater = false; this.attackT = 0; this.combo = 0; this.comboT = 0; this.swingId = 0; this.holdT = 0; this.spinT = 0; this.invuln = 0; this.kx = 0; this.ky = 0;
  }
  get hurtBox() { return { x: this.x + 4, y: this.y + 4, w: 8, h: 11 }; }
  get dmg() { return this.spinT > 0 ? 1 : this.combo === 3 ? 2 : 1; }
  get power() { return this.spinT > 0 ? 90 : this.combo === 3 ? 150 : 50; }
  // Active attack area: a box in front for a strike, a big box around for a spin.
  get strikeBox() {
    if (this.spinT > 0) return { x: this.x + 8 - 27, y: this.y + 10 - 27, w: 54, h: 54 };
    if (this.attackT <= 0) return null;
    const fx = Math.abs(this.face.x) > Math.abs(this.face.y) ? Math.sign(this.face.x) : 0, fy = fx ? 0 : Math.sign(this.face.y) || 1;
    const big = this.combo === 3, size = big ? 22 : 16, reach = big ? 14 : 12;
    const cx = this.x + 8 + fx * reach, cy = this.y + 10 + fy * (reach - 2);
    return { x: cx - size / 2, y: cy - size / 2, w: size, h: size };
  }
  get charged() { return this.holdT >= SPIN_HOLD; }
  hurt(fromX, fromY) { // 1 second of invincibility plus a shove away from the source
    this.invuln = 1;
    const dx = this.x + 8 - fromX, dy = this.y + 8 - fromY, m = Math.hypot(dx, dy) || 1;
    this.kx = dx / m * 150; this.ky = dy / m * 150; this.attackT = 0; this.spinT = 0; this.holdT = 0;
  }
  update(dt, input, scene, abilities = {}) {
    const { x, y } = input.axis;
    if (x || y) this.face = { x, y };
    if (this.invuln > 0) this.invuln -= dt;
    if (this.comboT > 0) this.comboT -= dt; else if (this.attackT <= 0) this.combo = 0;
    if (this.attackT > 0) this.attackT -= dt;
    if (this.spinT > 0) this.spinT -= dt;
    if (input.pressed('attack') && this.attackT <= 0 && this.spinT <= 0) {
      this.combo = this.comboT > 0 && this.combo < 3 ? this.combo + 1 : 1;
      this.attackT = SWING; this.comboT = COMBO_WINDOW; this.swingId++;
    }
    if (input.held('attack')) this.holdT += dt;
    else { if (this.holdT >= SPIN_HOLD && abilities.spin && this.spinT <= 0) { this.spinT = SPIN_TIME; this.attackT = 0; this.swingId++; } this.holdT = 0; }
    if (this.dashCd > 0) this.dashCd -= dt;
    if (abilities.dash && input.pressed('dash') && this.dashCd <= 0 && this.dashT <= 0 && !(this.kx || this.ky)) { // dash: 3 tiles in 0.2 s, 1 s cooldown, brief invincibility
      const m = Math.hypot(x, y), d = m > 0.2 ? { x: x / m, y: y / m } : this.face, dm = Math.hypot(d.x, d.y) || 1;
      this.dir = { x: d.x / dm, y: d.y / dm }; this.dashT = DASH_TIME; this.dashCd = DASH_CD; this.invuln = Math.max(this.invuln, DASH_TIME + 0.08); this.attackT = 0; this.holdT = 0; this.justDashed = true;
    }
    if (this.dashT > 0) {
      this.dashT -= dt; this.trail.push({ x: this.x, y: this.y, t: 0.25 });
      this._move(this.dir.x * DASH_SPEED * dt, 0, scene); this._move(0, this.dir.y * DASH_SPEED * dt, scene);
    }
    for (const t of this.trail) t.t -= dt; this.trail = this.trail.filter(t => t.t > 0);
    this.inWater = scene.tileAt ? scene.tileAt(this.x + 8, this.y + 12) === 's' : false;
    const sp = this.inWater ? 0.7 : 1, k = Math.hypot(this.kx, this.ky);
    if (this.dashT > 0) { /* dashing: movement handled above */ }
    else if (k > 5) { this._move(this.kx * dt, 0, scene); this._move(0, this.ky * dt, scene); const f = Math.max(0, k - 500 * dt) / k; this.kx *= f; this.ky *= f; }
    else { this.kx = this.ky = 0; this._move(x * SPEED * sp * dt, 0, scene); this._move(0, y * SPEED * sp * dt, scene); }
  }
  _move(dx, dy, scene) {
    const nx = this.x + dx, ny = this.y + dy;
    if (!boxHitsSolid(scene, nx + this.ox, ny + this.oy, this.w, this.h)) { this.x = nx; this.y = ny; }
  }
  draw(r, t = 0) {
    for (const t of this.trail) r.rect(t.x + 5, t.y + 11, 6, 4, `rgba(220,200,160,${t.t * 2})`); // dash dust
    if (this.invuln > 0 && this.dashT <= 0 && Math.floor(this.invuln * 12) % 2) return; // blink while invincible
    r.rect(this.x + 3, this.y + 14, 10, 2, '#0004');
    if (this.inWater) { r.rect(this.x + 1, this.y + 12, 14, 3, 'rgba(255,255,255,0.7)'); r.rect(this.x + 3, this.y + 14, 10, 2, 'rgba(120,190,230,0.9)'); }
    r.rect(this.x + 4, this.y + 2, 8, 12, this.charged ? '#fff3b0' : '#e8b040'); // body (glows when the spin is charged)
    r.rect(this.x + 5, this.y, 6, 5, '#8a5a3a');
    if (this.look === 'girl') { r.rect(this.x + 4, this.y - 1, 8, 3, '#2a1a1a'); r.rect(this.x + 11, this.y + 2, 2, 8, '#2a1a1a'); r.rect(this.x + 4, this.y + 11, 8, 3, '#c0392b'); } // hair braid, red wrap
    else r.rect(this.x + 5, this.y - 1, 6, 2, '#2a1a1a'); // short hair
    if (this.gold) r.rect(this.x + 13, this.y + 3, 2, 10, '#f2c230'); // golden stick carried at the side
    r.rect(this.x + 7 + Math.sign(this.face.x) * 2, this.y + 6 + Math.sign(this.face.y) * 2, 2, 2, '#fff');
    if (this.spinT > 0) { // stick sweeping round the wanderer
      const a = (SPIN_TIME - this.spinT) / SPIN_TIME * Math.PI * 4, cx = this.x + 8, cy = this.y + 10;
      for (let i = 0; i < 4; i++) { const b = a + i * Math.PI / 2; r.rect(cx + Math.cos(b) * 20 - 3, cy + Math.sin(b) * 20 - 3, 6, 6, this.gold ? '#f2c230' : '#d9c08a'); }
    } else { const s = this.strikeBox; if (s) r.rect(s.x + 3, s.y + 3, s.w - 6, s.h - 6, this.combo === 3 ? '#ffe9a0' : this.gold ? '#f2c230' : '#d9c08a'); }
  }
}
