// Canvas, integer-ish scaling, camera, and colour/grey effect.
export const W = 320, H = 192, TILE = 16;
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.cam = { x: 0, y: 0 }; this.colour = 1; this.sh = null; this.sweep = null; this.shakeOn = true;
    canvas.width = W; canvas.height = H; this.ctx.imageSmoothingEnabled = false;
    addEventListener('resize', () => this.resize()); this.resize();
  }
  resize() {
    const st = this.canvas.style;
    if (!matchMedia('(pointer:coarse) and (orientation:landscape)').matches) { st.width = st.height = st.left = st.top = st.margin = st.inset = ''; return; } // desktop and portrait phones: the page frame sizes the canvas (CSS)
    const s = Math.max(1, Math.min(innerWidth / W, innerHeight / H)), k = s >= 2 ? Math.floor(s) : s; // phones in landscape: crisp integer scale when possible
    st.inset = 'auto'; st.margin = '0'; st.width = W * k + 'px'; st.height = H * k + 'px'; st.left = (innerWidth - W * k) / 2 + 'px'; st.top = (innerHeight - H * k) / 2 + 'px';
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
  // Desaturate the frame by (1 - colour). With `sweep` = { x, y, r } (world position and radius) everything inside the circle is already
  // back in full colour, with a soft 14 px edge. Uses the canvas 'saturation' blend: a grey layer of alpha g keeps each pixel's
  // luminance and removes g of its colour. No pixel loops.
  grey(colour, sweep = this.sweep) {
    if (colour >= 1 && !sweep) return;
    const c = this.ctx, g = 1 - colour; let fill = `rgba(128,128,128,${g})`;
    if (sweep) {
      const x = sweep.x - this.cam.x, y = sweep.y - this.cam.y, o = Math.max(1, sweep.r + 7), gr = c.createRadialGradient(x, y, 0, x, y, o);
      gr.addColorStop(0, 'rgba(128,128,128,0)'); gr.addColorStop(Math.max(0, sweep.r - 7) / o, 'rgba(128,128,128,0)'); gr.addColorStop(1, fill); fill = gr;
    }
    c.globalCompositeOperation = 'saturation'; c.fillStyle = fill; c.fillRect(-8, -8, W + 16, H + 16); c.globalCompositeOperation = 'source-over';
  }
}
