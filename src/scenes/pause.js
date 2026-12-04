import { W, H } from '../renderer.js';
import { Menu, panel } from './menu.js';
import { SettingsScene } from './settings.js';
import { HelpScene } from './help.js';
import { questList, fill } from '../systems/quests.js';
// Pause menu: Resume, Quest Log, Map, Settings, Save and Quit.
export class PauseScene {
  noHud = true; // hide the web overlays
  constructor(world) { this.world = world; this.view = 'menu'; }
  enter(game) {
    const u = game.text.ui;
    this.menu = new Menu([
      { label: u.resume, select: g => g.pop() },
      { label: u.questLog, select: () => { this.view = 'log'; } },
      { label: u.map, select: () => { this.view = 'map'; } },
      { label: u.howToPlay, select: g => g.push(new HelpScene()) },
      { label: u.settings, select: g => g.push(new SettingsScene()) },
      { label: u.saveQuit, select: g => { this.world.save(g); g.toTitle(); } },
    ], 60, 56, 14);
  }
  update(dt, game) {
    const i = game.input;
    if (i.pressed('pause')) { if (this.view === 'menu') game.pop(); else this.view = 'menu'; return; }
    if (this.view !== 'menu') { if (i.pressed('action') || i.pressed('attack') || i.tap) this.view = 'menu'; return; }
    this.menu.update(game);
  }
  draw(r, game) {
    const c = r.ctx, u = game.text.ui, st = game.state;
    c.fillStyle = '#000a'; c.fillRect(0, 0, W, H); panel(r, 40, 20, W - 80, H - 40);
    if (this.view === 'menu') { r.text(u.pauseTitle, 52, 40, '#d9b05a'); this.menu.draw(r); r.text(fill(u.drumPieces, { n: st.drumPieces }), 52, H - 30, '#c8c0d8'); return; }
    if (this.view === 'map') return this.drawMap(r, game);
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
  drawMap(r, game) {
    const c = r.ctx, u = game.text.ui, st = game.state, names = u.landNames, cols = ['#5f9e4a', '#3d7a3a', '#3a78b8', '#8a70c0', '#c0623a'];
    r.text(u.map, 52, 40, '#d9b05a');
    const xs = [60, 100, 140, 180, 220], ys = [90, 70, 100, 66, 92];
    c.strokeStyle = '#6a607a'; c.lineWidth = 2; c.beginPath(); xs.forEach((x, i) => i ? c.lineTo(x + 12, ys[i] + 12) : c.moveTo(x + 12, ys[i] + 12)); c.stroke();
    names.forEach((n, i) => {
      const done = i < st.landsRestored, open = i <= st.landsRestored;
      c.fillStyle = done ? cols[i] : open ? '#8a8a96' : '#4a4458'; c.fillRect(xs[i], ys[i], 24, 24);
      if (i === st.land) { c.strokeStyle = '#f2c230'; c.strokeRect(xs[i] - 2, ys[i] - 2, 28, 28); r.text(u.here, xs[i] - 6, ys[i] + 38, '#f2c230'); }
      else if (!open) r.text(u.locked, xs[i] - 2, ys[i] + 38, '#6a607a');
      r.text(String(i + 1), xs[i] + 9, ys[i] + 17, '#1b1530');
    });
    r.text(names[st.land], 52, H - 36, '#c8c0d8');
  }
}
function wrap(ctx, text, w) {
  ctx.font = '8px monospace'; const out = []; let cur = '';
  for (const word of text.split(' ')) { const t = cur ? cur + ' ' + word : word; if (ctx.measureText(t).width > w && cur) { out.push(cur); cur = word; } else cur = t; }
  if (cur) out.push(cur); return out;
}
