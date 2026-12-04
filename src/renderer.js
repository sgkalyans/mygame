// Canvas, integer-ish scaling, camera, and colour/grey effect.
export const W = 320, H = 192, TILE = 16;
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.cam = { x: 0, y: 0 }; this.colour = 1; // 0 = grey world, 1 = full colour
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
  begin() { this.ctx.setTransform(1, 0, 0, 1, 0, 0); this.ctx.fillStyle = '#1b1530'; this.ctx.fillRect(0, 0, W, H); }
  rect(x, y, w, h, c) { this.ctx.fillStyle = c; this.ctx.fillRect(Math.round(x - this.cam.x), Math.round(y - this.cam.y), w, h); }
  text(s, x, y, c = '#fff') { this.ctx.fillStyle = c; this.ctx.font = '8px monospace'; this.ctx.fillText(s, x, y); }
  // Desaturate the finished frame by (1 - colour).
  finish() {
    if (this.colour >= 1) return;
    const c = this.ctx, d = c.getImageData(0, 0, W, H), a = d.data, g = 1 - this.colour;
    for (let i = 0; i < a.length; i += 4) {
      const l = a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11;
      a[i] += (l - a[i]) * g; a[i + 1] += (l - a[i + 1]) * g; a[i + 2] += (l - a[i + 2]) * g;
    }
    c.putImageData(d, 0, 0);
  }
}
