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
  // Desaturate the frame by (1 - colour). With sweepX set, pixels left of it are already restored to full colour (soft 14 px edge).
  // Uses the canvas 'saturation' blend: a grey layer of alpha g keeps each pixel's luminance and removes g of its colour. No pixel loops.
  grey(colour, sweepX = this.sweepX) {
    if (colour >= 1 && sweepX == null) return;
    const c = this.ctx, g = 1 - colour; let fill = `rgba(128,128,128,${g})`;
    if (sweepX != null) { const gr = c.createLinearGradient(sweepX - 7, 0, sweepX + 7, 0); gr.addColorStop(0, 'rgba(128,128,128,0)'); gr.addColorStop(1, fill); fill = gr; }
    c.globalCompositeOperation = 'saturation'; c.fillStyle = fill; c.fillRect(-8, -8, W + 16, H + 16); c.globalCompositeOperation = 'source-over';
  }
}
