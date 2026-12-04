// Canvas, integer-ish scaling, camera, and colour/grey effect.
export const W = 320, H = 192, TILE = 16;
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.cam = { x: 0, y: 0 }; this.colour = 1; this.sh = null; this.sweepX = null; this.shakeOn = true;
    canvas.width = W; canvas.height = H; this.ctx.imageSmoothingEnabled = false;
    addEventListener('resize', () => this.resize()); this.resize();
  }
  resize() {
    const s = Math.max(1, Math.min(innerWidth / W, innerHeight / H));
    const k = s >= 2 ? Math.floor(s) : s; // crisp integer scale when possible
    this.canvas.style.width = W * k + 'px'; this.canvas.style.height = H * k + 'px';
    this.canvas.style.left = (innerWidth - W * k) / 2 + 'px'; this.canvas.style.top = (innerHeight - H * k) / 2 + 'px';
    this.canvas.style.margin = '0'; this.canvas.style.inset = 'auto';
  }
  follow(tx, ty, mapW, mapH) { // camera follows target, clamped to map edges
    this.cam.x = Math.round(Math.max(0, Math.min(mapW - W, tx - W / 2)));
    this.cam.y = Math.round(Math.max(0, Math.min(mapH - H, ty - H / 2)));
  }
  shake(mag = 3, dur = 0.25) { if (this.shakeOn) this.sh = { mag, t: dur, d: dur }; }
  tick(dt) { if (this.sh && (this.sh.t -= dt) <= 0) this.sh = null; }
  begin() {
    const k = this.sh ? this.sh.mag * this.sh.t / this.sh.d : 0, c = this.ctx;
    c.setTransform(1, 0, 0, 1, Math.round((Math.random() - .5) * 2 * k), Math.round((Math.random() - .5) * 2 * k));
    c.fillStyle = '#1b1530'; c.fillRect(-8, -8, W + 16, H + 16);
  }
  rect(x, y, w, h, c) { this.ctx.fillStyle = c; this.ctx.fillRect(Math.round(x - this.cam.x), Math.round(y - this.cam.y), w, h); }
  text(s, x, y, c = '#fff') { this.ctx.fillStyle = c; this.ctx.font = '8px monospace'; this.ctx.fillText(s, x, y); }
  // Desaturate the frame by (1 - colour). With sweepX set, pixels left of it are already restored to full colour.
  grey(colour, sweepX = this.sweepX) {
    if (colour >= 1 && sweepX == null) return;
    const c = this.ctx, d = c.getImageData(0, 0, W, H), a = d.data, g = 1 - colour;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = sweepX == null ? g : g * Math.min(1, Math.max(0, (x - sweepX) / 14 + 0.5)); if (k <= 0) continue;
      const i = (y * W + x) * 4, l = a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11;
      a[i] += (l - a[i]) * k; a[i + 1] += (l - a[i + 1]) * k; a[i + 2] += (l - a[i + 2]) * k;
    }
    c.putImageData(d, 0, 0);
  }
}
