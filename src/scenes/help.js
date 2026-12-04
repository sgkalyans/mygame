import { W, H } from '../renderer.js';
import { panel } from './menu.js';
import { fill } from '../systems/quests.js';
// "How to Play": page 1 is the goal, page 2 the controls (keyboard or touch, whichever the player is using) and tips.
// Action / Right / tap = next page, Left = back, Esc closes. All text comes from ui.help.
export class HelpScene {
  opaque = true;
  constructor(onClose) { this.page = 0; this.onClose = onClose; }
  wrap(ctx, s, w) { ctx.font = '8px monospace'; const out = []; let cur = ''; for (const word of s.split(' ')) { const t = cur ? cur + ' ' + word : word; if (ctx.measureText(t).width > w && cur) { out.push(cur); cur = word; } else cur = t; } if (cur) out.push(cur); return out; }
  next(game) { if (this.page === 1) { game.pop(); this.onClose?.(game); } else { this.page = 1; game.audio.sfx('blip'); } }
  update(dt, game) {
    const i = game.input;
    if (i.pressed('pause')) { game.pop(); this.onClose?.(game); return; }
    if (i.nav.x < 0 && this.page > 0) { this.page = 0; return; }
    if (i.pressed('action') || i.pressed('attack') || i.nav.x > 0 || i.nav.y > 0 || i.tap) this.next(game);
  }
  draw(r, game) {
    const c = r.ctx, h = game.text.ui.help, touch = game.input.touch || matchMedia('(pointer:coarse)').matches;
    c.fillStyle = '#1b1530'; c.fillRect(0, 0, W, H); panel(r, 8, 8, W - 16, H - 16);
    r.text(h.title, 20, 24, '#f2c230'); r.text(fill(h.page, { a: this.page + 1, b: 2 }), W - 70, 24, '#8a809a');
    let y = 40; const lines = this.page === 0 ? h.goal : [...(touch ? h.touch : h.keys), ...h.tips];
    lines.forEach((s, k) => { const col = this.page === 0 && k === 0 ? '#fff' : this.page === 1 && k >= (touch ? h.touch : h.keys).length ? '#9ec8f0' : '#d8d0e8'; for (const l of this.wrap(c, s, W - 44)) { r.text(l, 20, y, col); y += 10; } y += 4; });
    if (Math.floor(performance.now() / 500) % 2) r.text(this.page === 0 ? h.next : h.close, 20, H - 16, '#d9b05a');
  }
}
