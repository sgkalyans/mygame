import { W, H } from '../renderer.js';
import { questList } from '../systems/quests.js';
// Pause menu with a quest log. (Map, Settings and Save arrive in later stages.)
export class PauseScene {
  constructor() { this.sel = 0; this.view = 'menu'; }
  update(dt, game) {
    const i = game.input;
    if (i.pressed('pause')) { if (this.view === 'menu') game.pop(); else this.view = 'menu'; return; }
    if (this.view === 'log') { if (i.pressed('action') || i.pressed('attack')) this.view = 'menu'; return; }
    const prevAxis = this.ay || 0; this.ay = Math.round(i.axis.y);
    if (this.ay && this.ay !== prevAxis) this.sel = (this.sel + this.ay + 2) % 2;
    if (i.pressed('action') || i.pressed('attack')) { if (this.sel === 0) game.pop(); else { this.view = 'log'; } }
  }
  draw(r, game) {
    const c = r.ctx, u = game.text.ui;
    c.fillStyle = '#000a'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#1b1530'; c.fillRect(40, 20, W - 80, H - 40); c.strokeStyle = '#d9b05a'; c.lineWidth = 2; c.strokeRect(41, 21, W - 82, H - 42);
    if (this.view === 'menu') {
      r.text(u.pauseTitle, 52, 40, '#d9b05a');
      [u.resume, u.questLog].forEach((s, i) => r.text((this.sel === i ? '> ' : '  ') + s, 60, 64 + i * 16));
      return;
    }
    r.text(u.questLog, 52, 40, '#d9b05a');
    const qs = questList(game); let y = 58;
    for (const [label, done] of [[u.open, false], [u.finished, true]]) {
      r.text(label, 52, y, '#9ec8f0'); y += 11;
      const l = qs.filter(q => q.done === done);
      if (!l.length) { r.text(u.none, 60, y, '#8a809a'); y += 11; }
      for (const q of l) { r.text(q.title, 60, y); y += 10; for (const t of wrap(c, q.desc, 200)) { r.text(t, 60, y, '#c8c0d8'); y += 9; } }
      y += 4;
    }
  }
}
function wrap(ctx, text, w) {
  ctx.font = '8px monospace'; const out = []; let cur = '';
  for (const word of text.split(' ')) { const t = cur ? cur + ' ' + word : word; if (ctx.measureText(t).width > w && cur) { out.push(cur); cur = word; } else cur = t; }
  if (cur) out.push(cur); return out;
}
