import { W, H } from '../renderer.js';
import { newGame, applyMove, finish, chooseMove, legalMoves } from '../pallanguzhi/rules.js';
import { panel } from './menu.js';
import { fill } from '../systems/quests.js';
// The pallanguzhi board. Cups 0-6 (bottom, left to right) are yours; 7-13 (top, right to left) are the champion's.
// Seeds are sown counter-clockwise, one cup per step, so every move can be watched.
const STEP = 0.15, X = i => 52 + (i < 7 ? i : 13 - i) * 36, Y = i => i < 7 ? 128 : 80, R = 14;
export class PallanguzhiScene {
  opaque = true; // covers the whole screen, so scenes beneath are not drawn
  constructor(name, level, onEnd, lapse = 0) {
    this.name = name; this.level = level; this.lapse = lapse; this.onEnd = onEnd; this.s = newGame(); this.disp = this.s.board.slice(); this.ds = [0, 0];
    this.hand = 0; this.mode = 'choose'; this.cur = 3; this.t = 0; this.queue = []; this.pend = null; this.mover = 0; this.note = ''; this.noteT = 0; this.hot = -1; this.out = null; this.ask = 0; this.sel = -1; this.time = 0;
  }
  start(cup, game) {
    const r = applyMove(this.s, cup); this.queue = r.steps; this.dur = Math.min(STEP, 3 / r.steps.length); this.pend = r.state; this.mover = this.s.turn; this.mode = 'anim'; this.t = 0; this.hand = 0; this.noteT = 0; game.audio.sfx('blip');
  }
  step(st, game) {
    this.hot = st.cup;
    if (st.type === 'pick') { this.hand = this.disp[st.cup]; this.disp[st.cup] = 0; game.audio.sfx('swing'); }
    else if (st.type === 'sow') { this.disp[st.cup]++; this.hand--; if (this.dur > 0.05 || this.hand % 3 === 0) game.audio.sfx('pop'); }
    else { this.disp[st.cup] = 0; this.ds[this.mover] += st.n; game.audio.sfx('coin'); this.note = fill(game.text.ui.pallanguzhi.captured, { n: st.n }); this.noteT = 1.6; }
  }
  settle(game) {
    this.s = this.pend; this.disp = this.s.board.slice(); this.ds = this.s.stores.slice(); this.hot = -1; this.hand = 0;
    const f = finish(this.s); if (f) return this.end(f, game);
    this.mode = this.s.turn === 0 ? 'choose' : 'ai'; this.t = 0;
    if (this.mode === 'choose' && this.s.board[this.cur] === 0) this.cur = legalMoves(this.s.board, 0)[0];
  }
  end(f, game) { this.out = f; this.mode = 'over'; game.audio.sfx(f.winner === 0 ? 'fanfare' : f.winner === 1 ? 'bad' : 'chime'); }
  update(dt, game) {
    const inp = game.input, ui = game.text.ui.pallanguzhi; this.time += dt; if (this.noteT > 0) this.noteT -= dt; if (this.ask > 0) this.ask -= dt;
    if (this.mode === 'over') { if (inp.pressed('action') || inp.pressed('attack') || inp.tap) { game.pop(); this.onEnd(game, this.out.winner === 0 ? 'win' : this.out.winner === 1 ? 'lose' : 'draw'); } return; }
    const gt = inp.tap && inp.tap.x > W - 64 && inp.tap.y > 16 && inp.tap.y < 32; // touch: tap "Give up" twice
    if (inp.pressed('pause') || gt) { // two presses within two seconds give up the game
      if (this.ask > 0) { this.end({ stores: [0, 1], winner: 1, forfeit: true }, game); this.note = ui.forfeit; } else { this.ask = 2; game.audio.sfx('blip'); } return;
    }
    if (this.mode === 'anim') {
      this.t += dt * (inp.held('action') ? 3 : 1); // hold E to speed up
      while (this.t >= this.dur && this.queue.length) { this.t -= this.dur; this.step(this.queue.shift(), game); }
      if (!this.queue.length && this.t >= 0.45) this.settle(game);
    } else if (this.mode === 'ai') {
      this.t += dt; // the champion thinks, then shows the cup it picked (gold highlight and arrow) before sowing
      if (this.t > 0.7 && this.aiPick === undefined) { this.aiPick = chooseMove(this.s, this.level, Math.random, this.lapse); this.hot = this.aiPick; this.noteT = 0; game.audio.sfx('blip'); }
      if (this.t > 1.7) { const m = this.aiPick; this.aiPick = undefined; this.start(m, game); }
    } else {
      const n = inp.nav.x, legal = legalMoves(this.s.board, 0);
      if (n) { let c = this.cur; do c = (c + n + 7) % 7; while (this.s.board[c] === 0); this.cur = c; game.audio.sfx('blip'); }
      let pick = -1; if (inp.pressed('action') || inp.pressed('attack')) pick = this.cur;
      const tp = inp.tap; if (tp) for (let i = 0; i < 7; i++) if (Math.hypot(tp.x - X(i), tp.y - Y(i)) < R + 6) { if (i === this.sel && this.s.board[i] > 0) pick = i; else { this.cur = i; this.sel = i; game.audio.sfx('blip'); } } // first tap shows the preview, second plays
      if (pick >= 0) { if (legal.includes(pick)) this.start(pick, game); else { this.note = ui.empty; this.noteT = 1.2; game.audio.sfx('bad'); } }
    }
  }
  seeds(c, i, n) { // little seeds in a spiral inside the cup, then the count
    for (let k = 0; k < Math.min(n, 12); k++) { const a = k * 2.4 + i, d = 2 + Math.sqrt(k) * 3; c.fillStyle = k % 3 ? '#e8d8a8' : '#c9a050'; c.fillRect(Math.round(X(i) + Math.cos(a) * d - 1), Math.round(Y(i) + Math.sin(a) * d - 1), 3, 3); }
  }
  draw(r, game) {
    const c = r.ctx, ui = game.text.ui.pallanguzhi, st = this.mode === 'over' ? this.out.stores : this.ds;
    c.fillStyle = '#1e120c'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#6b3f22'; c.fillRect(24, 56, 272, 96); c.fillStyle = '#8a5530'; c.fillRect(27, 59, 266, 90);
    r.text(ui.title, 8, 12, '#d9b05a'); r.text(this.name, W - 8 - c.measureText(this.name).width, 12, '#d9b05a');
    r.text(ui.giveUp, W - 56, 26, '#9a8a7a'); r.text(`${ui.you} ${st[0]}`, 40, 38, '#fff'); r.text(`${ui.foe} ${st[1]}`, W - 40 - 64, 38, '#fff');
    for (let i = 0; i < 14; i++) {
      const hot = i === this.hot, sel = this.mode === 'choose' && i === this.cur;
      c.fillStyle = hot ? '#f2c230' : sel ? '#fff3b0' : '#2a160c'; c.beginPath(); c.arc(X(i), Y(i), R + 2, 0, 7); c.fill();
      c.fillStyle = '#4a2812'; c.beginPath(); c.arc(X(i), Y(i), R, 0, 7); c.fill();
      this.seeds(c, i, this.disp[i]); const lab = String(this.disp[i]); r.text(lab, X(i) - lab.length * 2.5, i < 7 ? Y(i) + R + 12 : Y(i) - R - 6, this.disp[i] ? '#fff' : '#7a6a5a');
    }
    if (this.mode === 'ai' && this.aiPick !== undefined) r.text('v', X(this.aiPick) - 2, Y(this.aiPick) - R - 16, '#f2c230');
    if (this.mode === 'choose') r.text('^', X(this.cur) - 2, Y(this.cur) + R + 24, '#f2c230');
    let msg = this.mode === 'choose' ? ui.yourTurn : this.mode === 'ai' ? fill(this.aiPick !== undefined ? ui.foePicks : ui.foeTurn, { name: this.name }) : fill(ui.hand, { n: Math.max(0, this.hand) });
    if (this.noteT > 0) msg = this.note; if (this.ask > 0) msg = ui.forfeitAsk;
    if (this.mode === 'choose' && this.s.board[this.cur] > 0 && !this.noteT && !this.ask) { const n = applyMove(this.s, this.cur).captured; msg = n ? fill(ui.preview, { n }) : ui.previewNone; }
    r.text(msg, 12, 172, this.noteT > 0 || this.ask > 0 || (this.mode === 'choose' && msg === fill(ui.preview, { n: msg.replace(/\D/g, '') })) ? '#f2c230' : '#fff'); r.text(game.input.touch ? ui.tapHelp : ui.help, 12, 184, '#9a8a7a');
    if (this.mode === 'over') {
      const o = this.out; panel(r, 40, 56, W - 80, 64);
      const t = o.winner === 0 ? ui.win : o.winner === 1 ? ui.lose : ui.draw; r.text(t, W / 2 - c.measureText(t).width / 2, 76, '#f2c230');
      if (!o.forfeit) { const s = fill(ui.score, { a: o.stores[0], b: o.stores[1] }); r.text(s, W / 2 - c.measureText(s).width / 2, 92); } else r.text(this.note, 52, 92);
      r.text(ui.continue, W / 2 - c.measureText(ui.continue).width / 2, 108, '#9a8a7a');
    }
  }
}
