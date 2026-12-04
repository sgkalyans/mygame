import { boxHitsSolid } from '../systems/collision.js';
const SPEED = 90; // px/s (spec)
export class Player {
  constructor(x, y) { this.x = x; this.y = y; this.w = 10; this.h = 10; this.ox = 3; this.oy = 6; this.face = { x: 0, y: 1 }; }
  update(dt, input, scene) {
    const { x, y } = input.axis;
    if (x || y) this.face = { x, y };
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
  }
}
