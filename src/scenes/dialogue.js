import { W, H } from '../renderer.js';
import { TEXT_CPS } from '../systems/settings.js';
// A dialogue box on top of the world. Action types out faster, then advances.
const MAXW = 284;
export class DialogueScene {
  constructor(name, lines, onEnd) { this.name = name; this.lines = lines; this.i = 0; this.t = 0; this.onEnd = onEnd; this.wrapped = null; }
  wrap(ctx, text) {
    ctx.font = '8px monospace'; const out = []; let cur = '';
    for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > MAXW && cur) { out.push(cur); cur = w; } else cur = t; }
    if (cur) out.push(cur); return out;
  }
  update(dt, game) {
    this.t += dt * TEXT_CPS[game.settings.textSpeed];
    if (!game.input.pressed('action') && !game.input.pressed('attack')) return;
    const len = this.lines[this.i].length;
    if (this.t < len) this.t = len;
    else if (++this.i >= this.lines.length) { game.pop(); this.onEnd?.(game); } else { this.t = 0; this.wrapped = null; }
  }
  draw(r) {
    if (this.i >= this.lines.length) return;
    const c = r.ctx, line = this.lines[this.i];
    this.wrapped ??= this.wrap(c, line);
    const bx = 8, by = H - 62, bw = W - 16, bh = 54;
    c.fillStyle = '#1b1530'; c.fillRect(bx, by, bw, bh); c.strokeStyle = '#d9b05a'; c.lineWidth = 2; c.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
    if (this.name) { c.fillStyle = '#d9b05a'; c.fillRect(bx + 8, by - 6, c.measureText(this.name).width + 8, 12); r.text(this.name, bx + 12, by + 3, '#1b1530'); }
    let left = Math.floor(this.t), y = by + 18;
    for (const l of this.wrapped) { if (left <= 0) break; r.text(l.slice(0, left), bx + 10, y); left -= l.length + 1; y += 11; }
    if (this.t >= line.length && (Math.floor(this.t / 12) % 2)) r.text('v', bx + bw - 14, by + bh - 8, '#d9b05a');
  }
}
