import { W, H } from '../renderer.js';
import { analyze, validatePath, vkey, edgeKey } from '../kolam/checker.js';
// Kolam puzzle: draw ONE continuous line over every edge exactly once.
// Mouse/touch drag, or arrows (+ Action to place the start). Undo: Z / Backspace / dash. Reset: R.
export class KolamScene {
  noHud = true; // hide the web overlays
  constructor(puzzle, onSolve, lamp) {
    this.puzzle = puzzle; this.onSolve = onSolve; this.lamp = !!lamp; this.hidden = !!puzzle.dark && !lamp; this.a = analyze(puzzle);
    this.path = []; this.cursor = this.a.edges[0].a; this.flash = 0; this.flashTo = null; this.solved = 0; this.t = 0; this.drag = false;
    this.cell = Math.min(80, 260 / (Math.max(puzzle.cols, puzzle.rows) - 1)); this.ox = this.oy = 40; // SVG units; the board is a web overlay
    this.key = '';
  }
  pos(v) { return [this.ox + v[0] * this.cell, this.oy + v[1] * this.cell]; }
  enter(game) {
    this.audio = game.audio; const u = game.text.ui.kolam, $ = id => document.getElementById(id); this.E = { box: $('kolam'), svg: $('ksvg'), stat: $('kstat') }; this.u = u;
    $('kname').textContent = u.title; $('kundo').textContent = u.undo; $('kreset').textContent = u.reset; $('kclose').textContent = u.leave;
    const pt = e => { const rc = this.E.svg.getBoundingClientRect(), vb = this.E.svg.viewBox.baseVal, sc = Math.min(rc.width / vb.width, rc.height / vb.height); return [(e.clientX - rc.left - (rc.width - vb.width * sc) / 2) / sc, (e.clientY - rc.top - (rc.height - vb.height * sc) / 2) / sc]; };
    const svg = this.E.svg, W2 = this.puzzle.cols, mx = this.ox * 2 + (this.puzzle.cols - 1) * this.cell, my = this.oy * 2 + (this.puzzle.rows - 1) * this.cell; svg.setAttribute('viewBox', `0 0 ${mx} ${my}`); svg.classList.toggle('dark', !!this.puzzle.dark);
    this.h = { down: e => { if (this.solved) return; e.preventDefault(); this.drag = true; svg.setPointerCapture?.(e.pointerId); const [x, y] = pt(e); this.pointer(x, y, true); }, move: e => { if (this.drag) { const [x, y] = pt(e); this.pointer(x, y, false); } }, up: () => { this.drag = false; } };
    svg.addEventListener('pointerdown', this.h.down); svg.addEventListener('pointermove', this.h.move); svg.addEventListener('pointerup', this.h.up);
    this.btn = [['kundo', () => this.undo()], ['kreset', () => this.reset()], ['kclose', () => game.pop()]]; this.btn.forEach(([id, f]) => { const b = $(id); b.onclick = f; });
    this.E.box.classList.add('on'); this.render(true);
  }
  leave() { const svg = this.E.svg; svg.removeEventListener('pointerdown', this.h.down); svg.removeEventListener('pointermove', this.h.move); svg.removeEventListener('pointerup', this.h.up); this.E.box.classList.remove('on'); }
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
  // Rebuild the SVG board when something changed: dotted guides, chalk line, dots, and the status line.
  render(force) {
    const used = new Set(); for (let i = 0; i + 1 < this.path.length; i++) used.add(edgeKey(this.path[i], this.path[i + 1]));
    const cur = this.path.length ? this.end() : this.cursor, key = [this.path.length, this.solved > 0, cur.join(), this.hidden].join('|'); if (!force && key === this.key) return; this.key = key;
    const P = v => this.pos(v).join(','), u = this.u; let h = '';
    if (!this.hidden) for (const e of this.a.edges) if (!used.has(edgeKey(e.a, e.b))) { const [x1, y1] = this.pos(e.a), [x2, y2] = this.pos(e.b); h += `<line class="guide" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }
    if (this.path.length > 1) h += `<polyline class="chalk" points="${this.path.map(P).join(' ')}"/>`;
    for (const n of this.a.adj.values()) { const [x, y] = this.pos(n.p), on = !this.solved && n.p[0] === cur[0] && n.p[1] === cur[1]; h += `<circle class="${on ? 'cur' : 'dot'}" cx="${x}" cy="${y}" r="${on ? 13 : 9}"/>`; }
    this.E.svg.innerHTML = h; this.E.svg.classList.toggle('won', this.solved > 0);
    const stuck = this.path.length && !this.solved && !this.a.adj.get(vkey(...this.end())).n.some(nb => !used.has(nb.k));
    this.E.stat.textContent = this.solved ? u.solved : this.hidden ? u.dark : stuck ? u.stuck : this.path.length ? u.count.replace('{n}', used.size).replace('{m}', this.a.edges.length) : u.hint;
  }
  draw(r) { r.ctx.fillStyle = '#000b'; r.ctx.fillRect(0, 0, W, H); this.render(); if (this.flash > 0 && !this.flashed) { this.flashed = true; this.E.svg.classList.remove('bad'); void this.E.svg.getBoundingClientRect(); this.E.svg.classList.add('bad'); } if (this.flash <= 0) this.flashed = false; }
}
