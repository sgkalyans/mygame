import { W, H } from '../renderer.js';
import { Menu } from './menu.js';
import { SettingsScene } from './settings.js';
import { HelpScene } from './help.js';
import { solve, expandEdges } from '../kolam/checker.js';
import { readSlot, SLOTS, fmtTime } from '../systems/save.js';
import { fill } from '../systems/quests.js';
// Title: a kolam draws itself, then Continue / New Game / Settings. Slot picker, then boy/girl look for a new game.
export class TitleScene {
  opaque = true;
  constructor() { this.t = 0; this.view = 'main'; this.mode = 'new'; }
  enter(game) {
    const pz = game.kolams.h2, path = solve(pz); this.path = path; this.pz = pz; this.edges = expandEdges(pz).length;
    this.cell = 22; this.ox = W / 2 - (pz.cols - 1) * this.cell / 2; this.oy = 52;
    game.audio.setMusic('drone'); this.build(game);
  }
  build(game) {
    const u = game.text.ui, any = [1, 2, 3].some(n => readSlot(n));
    this.main = new Menu([
      { label: u.continue, disabled: !any, select: () => { this.mode = 'continue'; this.slots(game); } },
      { label: u.newGame, select: () => { this.mode = 'new'; this.slots(game); } },
      { label: u.howToPlay, select: g => g.push(new HelpScene()) },
      { label: u.settings, select: g => g.push(new SettingsScene()) },
    ], 112, 134, 13);
    this.menu = this.main; this.view = 'main';
  }
  slots(game) {
    const u = game.text.ui, items = [];
    for (let n = 1; n <= SLOTS; n++) {
      const d = readSlot(n);
      items.push({ label: d ? fill(u.slotInfo, { n, lands: d.lands, time: fmtTime(d.playTime) }) : fill(u.slot, { n }) + ': ' + u.empty, disabled: this.mode === 'continue' && !d,
        select: g => { if (this.mode === 'continue') g.startWorld(n, d); else { this.pending = n; this.looks(g); } } });
    }
    items.push({ label: u.back, select: g => this.build(g) });
    this.menu = new Menu(items, 70, 120, 14); this.view = 'slots';
  }
  looks(game) {
    const u = game.text.ui;
    this.menu = new Menu([{ label: u.boy, select: g => (g.playTime = 0, g.startWorld(this.pending, null, 'boy'), g.push(new HelpScene())) }, { label: u.girl, select: g => (g.playTime = 0, g.startWorld(this.pending, null, 'girl'), g.push(new HelpScene())) }, { label: u.back, select: g => this.slots(g) }], 120, 128, 14);
    this.view = 'looks';
  }
  update(dt, game) {
    this.t += dt;
    if (this.t < 5.5 && this.view === 'main' && (game.input.pressed('action') || game.input.pressed('attack') || game.input.tap)) { this.t = 5.5; return; }
    if (this.t < 5.5) return;
    if (this.view === 'looks' || this.view === 'main' || this.view === 'slots') this.menu.update(game);
    if (game.input.pressed('pause') && this.view !== 'main') this.build(game);
  }
  draw(r, game) {
    const c = r.ctx, u = game.text.ui;
    c.fillStyle = '#1b1530'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { c.fillStyle = '#d9b05a'; c.globalAlpha = 0.25; c.fillRect((i * 97) % W, (i * 53) % 60, 1, 1); } c.globalAlpha = 1;
    const k = Math.min(1, this.t / 4.5) * (this.path.length - 1), full = Math.floor(k), pos = v => [this.ox + v[0] * this.cell, this.oy + v[1] * this.cell];
    c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#f4f0e0'; c.beginPath();
    for (let i = 0; i <= full; i++) { const [x, y] = pos(this.path[i]); i ? c.lineTo(x, y) : c.moveTo(x, y); }
    if (full < this.path.length - 1) { const a = pos(this.path[full]), b = pos(this.path[full + 1]), f = k - full; c.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); }
    c.stroke();
    for (let x = 0; x < this.pz.cols; x++) for (let y = 0; y < this.pz.rows; y++) { const [px, py] = pos([x, y]); c.fillStyle = '#d9b05a'; c.fillRect(px - 2, py - 2, 4, 4); }
    c.font = 'bold 16px monospace'; c.fillStyle = '#f2c230'; const tw = c.measureText(u.title).width; c.fillText(u.title, (W - tw) / 2, 26);
    if (this.t >= 5.5) { if (this.view === 'slots') r.text(u.chooseSlot, 70, 108, '#d9b05a'); if (this.view === 'looks') r.text(u.chooseLook, 100, 116, '#d9b05a'); this.menu.draw(r); }
    else if (Math.floor(this.t * 2) % 2) r.text(u.pressAny, W / 2 - 36, H - 10, '#8a809a');
  }
}
