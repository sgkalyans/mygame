import { W, H } from '../renderer.js';
import { Player } from '../entities/player.js';
import { Npc } from '../entities/npc.js';
import { drawCentre } from './centres.js';
import { fill } from '../systems/quests.js';
import { fmtTime } from '../systems/save.js';
import { LAND_IDS } from '../systems/lands.js';
// The ending. Five drum pieces fly home and join, five festival vignettes, a night celebration where the clay horse
// wakes for one night, then the credits. Each caption lasts CAP seconds; skipping (E) jumps to the credits.
const CAP = 4, STORY = 10 * CAP, PIECE = ['#e8d8a8', '#f06a8a', '#3a9ad8', '#f2c230', '#c9503a'];
const FROM = [[-20, 20], [340, 30], [-20, 170], [340, 160], [160, -20]];
const SKY = [['#bfe8f0', '#7ac04a'], ['#cfe8b0', '#4a8a3a'], ['#9ad4f0', '#e8d8a0'], ['#c8c8e0', '#8a9ab0'], ['#f0c890', '#c9a050']];
const SARI = ['#c0392b', '#2f8a5a', '#d9a020', '#3a78b8', '#a04a9a', '#e07a2a'];
const ease = k => k * k * (3 - 2 * k), clamp = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k));
export class EndingScene {
  opaque = true;
  constructor(world) { this.world = world; this.t = 0; this.cue = {}; this.fw = []; this.credits = false; }
  enter(game) { const st = game.state; this.p = new Player(0, 0); this.p.look = st.look; this.p.gold = st.goldenStick; this.horse = new Npc({ kind: 'horse', x: 0, y: 0 }, 16); game.audio.setMusic('drone', 'finale'); }
  finish(game) { game.state.ended = true; this.world.save(game); game.renderer.sweepX = null; game.toTitle(); }
  update(dt, game) {
    const a = game.audio, inp = game.input; this.t += dt; const t = this.t;
    if (t > 1.5 && t < STORY && (inp.pressed('action') || inp.pressed('pause'))) { this.t = STORY; this.fw = []; a.setMusic('full', 'finale'); return; }
    if (t >= STORY && !this.credits) { this.credits = true; this.ct = 0; }
    if (this.credits) { this.ct += dt; if (this.ct > 1.5 && (inp.pressed('action') || inp.tap)) this.finish(game); else if (this.ct > 40) this.finish(game); }
    for (let i = 0; i < 5; i++) if (t > 0.4 + i * 1.2 + 1 && !this.cue['p' + i]) { this.cue['p' + i] = 1; a.sfx('chime'); }
    if (t > 6.6 && !this.cue.boom) { this.cue.boom = 1; a.sfx('thud'); a.sfx('fanfare'); game.renderer.shake(3, 0.5); a.setMusic('full', 'finale'); }
    if (t > 28 && t < STORY && Math.random() < dt * 2.2) { // fireworks over the night village
      const x = 40 + Math.random() * 240, y = 20 + Math.random() * 50, c = ['#f2c230', '#f06a8a', '#8cd0f0', '#fff'][Math.floor(Math.random() * 4)];
      for (let i = 0; i < 18; i++) { const an = i / 18 * 6.28, v = 30 + Math.random() * 25; this.fw.push({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, life: 1.2, c }); } a.sfx('pop');
    }
    for (const f of this.fw) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 30 * dt; f.life -= dt; } this.fw = this.fw.filter(f => f.life > 0);
  }
  drum(r, x, y, glow, parts = 5) { // the Festival Drum, built of five bands
    const c = r.ctx; if (glow > 0) { c.fillStyle = `rgba(255,220,120,${0.25 * glow})`; c.beginPath(); c.arc(x, y, 34 + glow * 14, 0, 7); c.fill(); }
    for (let i = 0; i < 5; i++) { const w = 36 - Math.abs(i - 2) * 3 + (i === 2 ? 4 : 0); r.rect(x - w / 2, y - 22 + i * 9, w, 9, i < parts ? (glow > 0 ? ['#b5532e', '#c0623a'][i % 2] : PIECE[i]) : '#ffffff18'); }
    if (parts >= 5) { r.rect(x - 20, y - 26, 40, 6, '#e8d0a0'); r.rect(x - 18, y + 20, 36, 3, '#f0c060'); }
  }
  dancers(r, cx, cy, t, rad, n = 8) {
    for (let i = 0; i < n; i++) { const a = i / n * 6.28 + t * 0.5, x = cx + Math.cos(a) * rad - 8, y = cy + Math.sin(a) * rad * 0.35 - 8 - Math.abs(Math.sin(t * 6 + i)) * 3;
      r.rect(x + 3, y + 14, 10, 2, '#0004'); r.rect(x + 4, y + 3, 8, 11, SARI[i % 6]); r.rect(x + 5, y, 6, 5, '#8a5a3a'); r.rect(x + 5, y - 1, 6, 2, '#2a1a1a'); r.rect(x + (Math.floor(t * 4 + i) % 2 ? 1 : 12), y + 2, 3, 3, '#8a5a3a'); }
  }
  sprite(r, obj, x, y, s, flip) { const c = r.ctx; c.save(); c.translate(x, y); c.scale(flip ? -s : s, s); obj.x = -8; obj.y = -14; obj.draw(r); c.restore(); }
  draw(r, game) {
    const c = r.ctx, t = this.t, T = game.text.ui.ending; r.cam.x = r.cam.y = 0; c.font = '8px monospace'; // the world camera must not offset this scene
    if (this.credits) return this.drawCredits(r, game, T);
    if (t < 8) { // dusk: the pieces fly in
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1a4a'); g.addColorStop(1, '#8a4a3a'); c.fillStyle = g; c.fillRect(0, 0, W, H); r.rect(0, 140, W, 52, '#3a2a1a');
      let n = 0; for (let i = 0; i < 5; i++) { const k = clamp((t - 0.4 - i * 1.2) / 1); if (k >= 1) n++; else if (k > 0) { const e = ease(k), x = FROM[i][0] + (160 - FROM[i][0]) * e, y = FROM[i][1] + (84 + i * 9 - FROM[i][1]) * e - Math.sin(k * 3.14) * 24; r.rect(x - 6, y - 4, 12, 8, PIECE[i]); r.rect(x - 8, y - 6, 16, 12, '#ffffff30'); } }
      this.drum(r, 160, 100, t > 6.6 ? clamp((t - 6.6) * 2) : 0, t > 6.6 ? 5 : n);
    } else if (t < 28) { // five festival vignettes
      const i = Math.min(4, Math.floor((t - 8) / CAP)), lt = (t - 8) - i * CAP, [sky, gr] = SKY[i], kind = game.text.land[LAND_IDS[i]].festival.kind;
      c.fillStyle = sky; c.fillRect(0, 0, W, 112); r.rect(0, 112, W, 80, gr); drawCentre(r, kind, 160, 118, 5 + lt); this.dancers(r, 160, 126, t, 70);
      this.drum(r, 30, 34, 1); c.fillStyle = `rgba(0,0,0,${1 - Math.min(clamp(lt / 0.5), clamp((CAP - lt) / 0.5))})`; c.fillRect(0, 0, W, H);
    } else { // night: the horse wakes
      const lt = t - 28, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#07061a'); g.addColorStop(1, '#1a1040'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) r.rect((i * 97) % W, (i * 53) % 90, 1, 1, Math.floor(t * 3 + i) % 4 ? '#fff' : '#889');
      r.rect(0, 120, W, 72, '#1a1830'); this.drum(r, 160, 100, 1); this.dancers(r, 160, 138, t, 100, 10);
      const wake = clamp((lt - 5) / 3), run = clamp((lt - 9) / 1), ang = (lt - 9) * 1.8, hx = 160 + (run ? Math.cos(ang) * 70 * run + 110 * (1 - run) : 110), hy = 138 + (run ? Math.sin(ang) * 14 * run : 0);
      if (wake > 0) { c.fillStyle = `rgba(255,220,120,${0.3 * wake})`; c.beginPath(); c.arc(hx, hy - 12, 26 * wake, 0, 7); c.fill(); }
      this.sprite(r, this.horse, hx, hy - (lt > 7 && lt < 9 ? Math.abs(Math.sin((lt - 7) * 3)) * 8 : 0), 2, run && Math.sin(ang) * 0 + Math.cos(ang + 1.57) > 0);
      if (wake > 0.6) r.rect(hx + (run ? 3 : 4), hy - 20, 3, 3, '#f2c230');
      this.p.x = 150; this.p.y = 134 - Math.abs(Math.sin(t * 6)) * 4; this.p.face = { x: 0, y: 1 }; this.p.draw(r);
      for (const f of this.fw) r.rect(f.x, f.y, 2, 2, f.c);
    }
    const cap = T.captions[Math.min(9, Math.floor(t / CAP))], lines = this.wrap(cap), y0 = H - 6 - lines.length * 11;
    c.fillStyle = '#000a'; c.fillRect(0, y0 - 9, W, H); lines.forEach((l, i) => r.text(l, W / 2 - c.measureText(l).width / 2, y0 + i * 11)); if (t > 1.5) r.text(T.skip, W - 40, 10, '#ffffff99');
  }
  wrap(s) { const out = []; let cur = ''; for (const w of s.split(' ')) { if ((cur + ' ' + w).length > 58 && cur) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; } out.push(cur); return out; }
  drawCredits(r, game, T) {
    const c = r.ctx, st = game.state, ct = this.ct; r.cam.x = r.cam.y = 0; c.font = '8px monospace'; c.fillStyle = '#07061a'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) r.rect((i * 97) % W, (i * 53) % H, 1, 1, Math.floor(ct * 2 + i) % 4 ? '#fff' : '#889');
    this.drum(r, 160, 36, 1); const v = { time: fmtTime(game.playTime), coins: st.coins, kolams: st.kolamsDone, champs: LAND_IDS.filter(l => st.champions?.[l]).length, gold: st.goldenStick ? T.yes : T.no };
    const y = Math.max(86, H - ct * 12);
    T.credits.forEach((l, i) => { const s = fill(l, v), yy = y + i * 12; if (yy > 70 && yy < H + 8) r.text(s, W / 2 - c.measureText(s).width / 2, yy, i === 0 ? '#f2c230' : '#fff'); });
  }
}
