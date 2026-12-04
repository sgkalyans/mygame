import { W, H } from '../renderer.js';
import { analyze, validatePath, vkey, edgeKey } from '../kolam/checker.js';
// Kolam puzzle: draw ONE continuous line over every edge exactly once.
// Mouse/touch drag, or arrows (+ Action to place the start). Undo: Z / Backspace / dash. Reset: R.
const BTN = [['undo', 36], ['reset', 128], ['leave', 220]], BW = 64;
export class KolamScene {
  constructor(puzzle, onSolve, lamp) {
    this.puzzle = puzzle; this.onSolve = onSolve; this.lamp = !!lamp; this.hidden = !!puzzle.dark && !lamp; this.a = analyze(puzzle);
    this.path = []; this.cursor = this.a.edges[0].a; this.flash = 0; this.flashTo = null; this.solved = 0; this.t = 0; this.drag = false;
    this.cell = Math.min(36, Math.floor(92 / (Math.max(puzzle.cols, puzzle.rows) - 1)));
    this.ox = Math.round(W / 2 - (puzzle.cols - 1) * this.cell / 2); this.oy = Math.round(86 - (puzzle.rows - 1) * this.cell / 2);
  }
  pos(v) { return [this.ox + v[0] * this.cell, this.oy + v[1] * this.cell]; }
  enter(game) {
    this.canvas = game.renderer.canvas; this.audio = game.audio;
    const pt = e => { const r = this.canvas.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    this.h = {
      down: e => { const [x, y] = pt(e); if (this.solved) return; if (this.button(x, y, game)) return; this.drag = true; this.pointer(x, y, true); },
      move: e => { if (this.drag) { const [x, y] = pt(e); this.pointer(x, y, false); } },
      up: () => { this.drag = false; },
    };
    this.canvas.addEventListener('pointerdown', this.h.down); addEventListener('pointermove', this.h.move); addEventListener('pointerup', this.h.up);
  }
  leave() { this.canvas.removeEventListener('pointerdown', this.h.down); removeEventListener('pointermove', this.h.move); removeEventListener('pointerup', this.h.up); }
  button(x, y, game) {
    if (y < H - 24) return false;
    for (const [name, bx] of BTN) if (x >= bx && x < bx + BW) { this[name](game); return true; }
    return false;
  }
  end() { return this.path[this.path.length - 1]; }
  nearVertex(x, y, r) { for (const n of this.a.adj.values()) { const [px, py] = this.pos(n.p); if (Math.hypot(px - x, py - y) < r) return n.p; } return null; }
  pointer(x, y, down) {
    const v = this.nearVertex(x, y, this.cell * 0.4); if (!v) return;
    if (!this.path.length) { if (down) this.path.push(v); return; }
    this.step(v);
  }
  // Move the line's end to adjacent vertex v: draws, or undoes if v is the previous vertex.
  step(v) {
    const e = this.end(); if (vkey(...v) === vkey(...e)) return;
    const k = edgeKey(e, v), nb = this.a.adj.get(vkey(...e)).n.find(n => n.k === k);
    if (!nb) return;
    const used = new Set(); for (let i = 0; i + 1 < this.path.length; i++) used.add(edgeKey(this.path[i], this.path[i + 1]));
    if (this.path.length > 1 && edgeKey(this.path[this.path.length - 2], e) === k) { this.path.pop(); return; }
    if (used.has(k)) { this.flash = 0.35; this.flashTo = v; this.audio?.sfx('bad'); return; }
    this.path.push(v); this.audio?.sfx('chalk');
    if (validatePath(this.puzzle, this.path).complete) this.solved = 0.001;
  }
  undo() { if (!this.solved) this.path.pop(); if (this.path.length) this.cursor = this.end(); }
  reset() { if (!this.solved) this.path = []; }
  leave2(game) { game.pop(); }
  update(dt, game) {
    const i = game.input; this.t += dt; if (this.flash > 0) this.flash -= dt;
    if (this.solved) { this.solved += dt; if (this.solved > 1.2 || (this.solved > 0.5 && i.pressed('action'))) { game.pop(); this.onSolve?.(game); } return; }
    if (i.pressed('pause')) { game.pop(); return; }
    if (i.pressed('undo') || i.pressed('dash')) this.undo();
    if (i.pressed('reset')) this.reset();
    const n = i.nav; if (!n || (!n.x && !n.y)) { if (i.pressed('action') && !this.path.length) this.path.push(this.cursor); return; }
    const from = this.path.length ? this.end() : this.cursor, len = Math.hypot(n.x, n.y); let best = null, bd = 0.5;
    for (const nb of this.a.adj.get(vkey(...from)).n) { const d = ((nb.p[0] - from[0]) * n.x + (nb.p[1] - from[1]) * n.y) / (len * Math.hypot(nb.p[0] - from[0], nb.p[1] - from[1])); if (d > bd) { bd = d; best = nb.p; } }
    if (!best) return;
    if (this.path.length) this.step(best); else this.cursor = best;
  }
  line(c, pts, col, w, dash) { c.setLineDash(dash || []); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { const [x, y] = this.pos(p); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); c.setLineDash([]); }
  draw(r, game) {
    const c = r.ctx, u = game.text.ui.kolam, puzzle = this.puzzle;
    c.fillStyle = '#000b'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#7a2f14'; c.fillRect(20, 8, W - 40, H - 16); c.strokeStyle = '#d9b05a'; c.lineWidth = 2; c.strokeRect(21, 9, W - 42, H - 18); // terracotta floor with a rice-flour dot grid
    c.fillStyle = 'rgba(255,250,240,0.12)'; for (let x = 26; x < W - 24; x += 8) for (let y = 14; y < H - 10; y += 8) c.fillRect(x, y, 1, 1);
    r.text(u.title, 30, 22, '#f2c230'); r.text(u.hint, 30, 34, '#fff3dc');
    const used = new Set(); for (let i = 0; i + 1 < this.path.length; i++) used.add(edgeKey(this.path[i], this.path[i + 1]));
    if (!this.hidden) for (const e of this.a.edges) { if (!used.has(edgeKey(e.a, e.b))) this.line(c, [e.a, e.b], puzzle.dark ? 'rgba(190,170,255,0.7)' : 'rgba(255,250,240,0.4)', 2, [1, 5]); } // dotted guide on strokes still to draw
    else r.text(u.dark, 30, 46, '#9ec8f0');
    const col = this.solved ? '#f2c230' : this.flash > 0 ? '#e03a4a' : '#fffaf0';
    if (this.path.length > 1) this.line(c, this.path, col, 5);
    if (this.flash > 0 && this.flashTo) this.line(c, [this.end(), this.flashTo], '#e03a4a', 2);
    for (const n of this.a.adj.values()) { const [x, y] = this.pos(n.p); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.fill(); }
    const cur = this.path.length ? this.end() : this.cursor, [cx, cy] = this.pos(cur);
    if (!this.solved) { c.fillStyle = '#f2c230'; c.beginPath(); c.arc(cx, cy, 5 + (Math.sin(this.t * 6) > 0 ? 1 : 0), 0, 7); c.fill(); }
    for (const [name, bx] of BTN) { c.fillStyle = '#4a2a18'; c.fillRect(bx, H - 22, BW, 12); c.strokeStyle = '#f2c230'; c.lineWidth = 1; c.strokeRect(bx + 0.5, H - 21.5, BW - 1, 11); r.text(u[name], bx + 6, H - 13, '#fff3dc'); }
    const stuck = this.path.length && !this.solved && !this.a.adj.get(vkey(...this.end())).n.some(nb => !used.has(nb.k));
    if (this.solved) r.text(u.solved, W / 2 - 40, H - 40, '#f2c230');
    else if (stuck) r.text(u.stuck, 30, H - 30, '#ffb0a0');
    else if (!this.path.length) r.text(u.start, 30, H - 30, '#9ec8f0');
    else r.text(u.count.replace('{n}', used.size).replace('{m}', this.a.edges.length), 30, H - 30, '#fff3dc');
  }
}
