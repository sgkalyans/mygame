import { boxHitsSolid } from '../systems/collision.js';
const SPEED = 90; // px/s (spec)
export class Player {
  constructor(x, y) { this.x = x; this.y = y; this.w = 10; this.h = 10; this.ox = 3; this.oy = 6; this.face = { x: 0, y: 1 }; this.attackT = 0; }
  // Strike hitbox in front of the player while an attack is active.
  get strikeBox() {
    if (this.attackT <= 0) return null;
    const fx = Math.abs(this.face.x) > Math.abs(this.face.y) ? Math.sign(this.face.x) : 0, fy = fx ? 0 : Math.sign(this.face.y) || 1;
    const cx = this.x + 8 + fx * 12, cy = this.y + 10 + fy * 10;
    return { x: cx - 8, y: cy - 8, w: 16, h: 16 };
  }
  update(dt, input, scene) {
    const { x, y } = input.axis;
    if (x || y) this.face = { x, y };
    if (this.attackT > 0) this.attackT -= dt;
    else if (input.pressed('attack')) this.attackT = 0.18;
    this._move(x * SPEED * dt, 0, scene); this._move(0, y * SPEED * dt, scene);
  }
  _move(dx, dy, scene) {
    const nx = this.x + dx, ny = this.y + dy;
    if (!boxHitsSolid(scene, nx + this.ox, ny + this.oy, this.w, this.h)) { this.x = nx; this.y = ny; }
  }
  draw(r) {
    r.rect(this.x + 3, this.y + 14, 10, 2, '#0004');
    r.rect(this.x + 4, this.y + 2, 8, 12, '#e8b040'); // body
    r.rect(this.x + 5, this.y, 6, 5, '#8a5a3a');       // head
    r.rect(this.x + 7 + Math.sign(this.face.x) * 2, this.y + 6 + Math.sign(this.face.y) * 2, 2, 2, '#fff'); // facing marker
    const s = this.strikeBox; if (s) r.rect(s.x + 3, s.y + 3, s.w - 6, s.h - 6, '#d9c08a'); // bamboo swing
  }
}
