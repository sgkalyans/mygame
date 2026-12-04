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
    if (!game.input.pressed('action') && !game.input.pressed('attack') && !game.input.tap) return;
    const len = this.lines[this.i].length;
    if (this.t < len) this.t = len;
    else if (++this.i >= this.lines.length) { game.pop(); this.onEnd?.(game); } else { this.t = 0; this.wrapped = null; }
  }
  // The box itself is a web overlay (src/ui.js); this supplies what it shows.
  dialogue() { const line = this.lines[Math.min(this.i, this.lines.length - 1)] || '', n = Math.floor(this.t); return { who: this.name, text: line.slice(0, n), done: n >= line.length }; }
  draw() {}
}
