import { W, H, TILE } from '../renderer.js';
import { DialogueScene } from './dialogue.js';
import { drawCentre } from './centres.js';
import { RestoredScene } from './restored.js';
// Festival cutscene (one look per land): villagers gather round the centrepiece, it bursts into life,
// and colour sweeps back across the screen. Then the rewards: heart, drum piece and the land's new ability.
const SARI = ['#c0392b', '#2f8a5a', '#d9a020', '#3a78b8', '#a04a9a', '#e07a2a'];
const BURST = { harvest: ['#fff'], cattle: ['#f06a8a', '#f2c230', '#3a9ad8', '#fff'], sea: ['#8cd0f0', '#fff', '#e0603a'], lamps: ['#f2c230', '#ffe9a0', '#fff'], rain: ['#8cc0e8', '#fff'] };
export class FestivalScene {
  noHud = true; // hide the web overlays
  constructor(world) { this.world = world; this.t = 0; this.petals = []; this.foam = []; this.done = false; this.cue = {}; }
  enter(game) {
    const w = this.world, p = w.player, c = w.map.center; this.kind = w.T.festival.kind; this.pot = { x: c.x * TILE, y: c.y * TILE };
    p.x = c.x * TILE; p.y = (c.y + 3) * TILE; p.face = { x: 0, y: -1 }; p.kx = p.ky = 0; w.camTarget = { x: this.pot.x, y: this.pot.y };
    this.vill = Array.from({ length: 10 }, (_, i) => ({ a: i / 10 * Math.PI * 2, col: SARI[i % SARI.length], seed: Math.random() * 6 }));
  }
  burst(n, up = 60) { const cols = BURST[this.kind]; for (let i = 0; i < n; i++) this.foam.push({ x: this.pot.x + (Math.random() - .5) * 20, y: this.pot.y - 8, vy: -up * (0.5 + Math.random()), vx: (Math.random() - .5) * 90, life: 1.5, c: cols[i % cols.length] }); }
  update(dt, game) {
    this.t += dt; const t = this.t, w = this.world, a = game.audio, cam = game.renderer.cam;
    if (t > 1.2 && !this.cue.music) { this.cue.music = 1; a.sfx('conch'); }
    if (t > 2.2 && !this.cue.fan) { this.cue.fan = 1; a.sfx('fanfare'); a.setMusic('full', w.map.id); }
    if (t > 2.5 && t < 4.2 && Math.random() < 0.5) this.burst(1, 40);
    if (t >= 4 && !this.cue.boil) { this.cue.boil = 1; a.sfx('pop'); game.renderer.shake(2, 0.4); this.burst(30, 110); }
    if (t >= 4.5 && t < 8.5) {
      game.renderer.sweep = { x: this.pot.x, y: this.pot.y, r: (t - 4.5) / 4 * 230 };
      if (Math.random() < 0.8) this.petals.push({ x: cam.x + Math.random() * W, y: cam.y - 4, vy: this.kind === 'rain' ? 140 : 25 + Math.random() * 20, vx: this.kind === 'rain' ? -10 : (Math.random() - .5) * 20, c: this.kind === 'rain' ? '#8cc0e8' : ['#f06a8a', '#f2c230', '#fff'][Math.floor(Math.random() * 3)] });
    }
    for (const f of this.foam) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 90 * dt; f.life -= dt; }
    for (const f of this.petals) { f.x += f.vx * dt + (this.kind === 'rain' ? 0 : Math.sin(t * 3 + f.y) * 0.3); f.y += f.vy * dt; }
    this.foam = this.foam.filter(f => f.life > 0); this.petals = this.petals.filter(f => f.y < cam.y + H + 8);
    if (t >= 8.5 && !this.done) {
      this.done = true; const st = game.state, F = w.T.festival;
      st.restored = true; st.landsRestored = st.land + 1; st.drumPieces = st.land + 1; st.maxHearts = Math.min(8, st.maxHearts + 1); st.hearts = st.maxHearts; st.quests.main = 'done';
      if (st.abilities[F.reward] !== undefined) st.abilities[F.reward] = true; else if (F.reward === 'ending') st.finaleReady = true;
      game.renderer.sweep = null; w.camTarget = null; game.audio.sfx('chime');
      game.push(new DialogueScene(null, F.lines, g => { g.pop(); w.save(g); g.push(new RestoredScene(w)); }));
    }
  }
  centre(r, t) { drawCentre(r, this.kind, this.pot.x, this.pot.y, t); }
  draw(r, game) {
    const c = r.ctx, t = this.t, bar = Math.min(14, t * 20);
    this.centre(r, t);
    for (const v of this.vill) { // villagers gather and dance round the centrepiece
      const k = Math.min(1, t / 1.2), rad = 150 - 98 * k, a = v.a + (t > 1.2 ? (t - 1.2) * 0.5 : 0), x = this.pot.x + Math.cos(a) * rad - 8, y = this.pot.y + Math.sin(a) * rad * 0.7 - 8 + Math.abs(Math.sin(t * 6 + v.seed)) * -3;
      r.rect(x + 3, y + 14, 10, 2, '#0004'); r.rect(x + 4, y + 3, 8, 11, v.col); r.rect(x + 5, y, 6, 5, '#8a5a3a'); r.rect(x + 5, y - 1, 6, 2, '#2a1a1a');
      if (t > 1.5) r.rect(x + (Math.floor(t * 4) % 2 ? 1 : 12), y + 2, 3, 3, '#8a5a3a'); // raised arm
    }
    for (const f of this.foam) r.rect(f.x - 2, f.y - 2, 4, 4, f.c);
    for (const f of this.petals) this.kind === 'rain' ? r.rect(f.x, f.y, 1, 5, f.c) : r.rect(f.x, f.y, 3, 2, f.c);
    if (t > 1.4 && t < 4.4) r.text(this.world.T.festival.elder, 20, H - 20, '#fff');
    c.fillStyle = '#000'; c.fillRect(0, 0, W, bar); c.fillRect(0, H - bar, W, bar);
  }
}
