import { W, H, TILE } from '../renderer.js';
import { DialogueScene } from './dialogue.js';
// Festival cutscene (one look per land): villagers gather round the centrepiece, it bursts into life,
// and colour sweeps back across the screen. Then the rewards: heart, drum piece and the land's new ability.
const SARI = ['#c0392b', '#2f8a5a', '#d9a020', '#3a78b8', '#a04a9a', '#e07a2a'];
const BURST = { harvest: ['#fff'], cattle: ['#f06a8a', '#f2c230', '#3a9ad8', '#fff'], sea: ['#8cd0f0', '#fff', '#e0603a'], lamps: ['#f2c230', '#ffe9a0', '#fff'], rain: ['#8cc0e8', '#fff'] };
export class FestivalScene {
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
      game.renderer.sweepX = (t - 4.5) / 4 * (W + 20) - 10;
      if (Math.random() < 0.8) this.petals.push({ x: cam.x + Math.random() * W, y: cam.y - 4, vy: this.kind === 'rain' ? 140 : 25 + Math.random() * 20, vx: this.kind === 'rain' ? -10 : (Math.random() - .5) * 20, c: this.kind === 'rain' ? '#8cc0e8' : ['#f06a8a', '#f2c230', '#fff'][Math.floor(Math.random() * 3)] });
    }
    for (const f of this.foam) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 90 * dt; f.life -= dt; }
    for (const f of this.petals) { f.x += f.vx * dt + (this.kind === 'rain' ? 0 : Math.sin(t * 3 + f.y) * 0.3); f.y += f.vy * dt; }
    this.foam = this.foam.filter(f => f.life > 0); this.petals = this.petals.filter(f => f.y < cam.y + H + 8);
    if (t >= 8.5 && !this.done) {
      this.done = true; const st = game.state, F = w.T.festival;
      st.restored = true; st.landsRestored = st.land + 1; st.drumPieces = st.land + 1; st.maxHearts = Math.min(8, st.maxHearts + 1); st.hearts = st.maxHearts; st.quests.main = 'done';
      if (st.abilities[F.reward] !== undefined) st.abilities[F.reward] = true; else if (F.reward === 'ending') st.finaleReady = true;
      game.renderer.sweepX = null; w.camTarget = null; game.audio.sfx('chime');
      game.push(new DialogueScene(null, F.lines, g => { g.pop(); w.save(g); }));
    }
  }
  centre(r, t) {
    const { x: px, y: py } = this.pot, rise = Math.min(1, Math.max(0, (t - 2.5) / 1.5)) * 6, fl = Math.floor(t * 8) % 2;
    switch (this.kind) {
      case 'cattle': { // painted ox with a bell garland
        r.rect(px - 16, py - 8, 30, 16, '#f4f0e0'); r.rect(px + 10, py - 14, 10, 12, '#f4f0e0'); r.rect(px + 8, py - 18, 3, 6, '#f2c230'); r.rect(px + 18, py - 18, 3, 6, '#f2c230'); r.rect(px - 14, py + 8, 4, 8, '#e8e0d0'); r.rect(px + 6, py + 8, 4, 8, '#e8e0d0');
        r.rect(px - 10, py - 8, 8, 6, '#e03a4a'); r.rect(px + 2, py - 4, 7, 6, '#3a9ad8'); r.rect(px + 6, py - 12, 14, 3, '#f06a8a'); for (let i = 0; i < 4; i++) r.rect(px + 7 + i * 3, py - 9 - (i % 2 + fl) * (t > 2.5 ? 1 : 0), 2, 3, '#f2c230'); break; }
      case 'sea': { // decorated boat with flags
        r.rect(px - 22, py - 2, 44, 8, '#8a5a3a'); r.rect(px - 26, py - 6, 8, 6, '#8a5a3a'); r.rect(px + 18, py - 6, 8, 6, '#8a5a3a'); r.rect(px - 22, py + 1, 44, 2, '#e0603a'); r.rect(px - 1, py - 26, 2, 24, '#6b4a3a');
        for (let i = 0; i < 6; i++) r.rect(px - 20 + i * 8, py - 10 - Math.sin(t * 5 + i) * 1, 5, 4, ['#e0603a', '#f2c230', '#3a9ad8'][i % 3]); r.rect(px + 1, py - 26, 14, 8, '#f4f0e0'); break; }
      case 'lamps': { // great lamp on a stand
        r.rect(px - 8, py + 4, 16, 12, '#8a8aa0'); r.rect(px - 12, py - 4, 24, 8, '#c9a24a'); r.rect(px - 8, py - 10, 16, 6, '#e0b84a');
        if (t > 2.4) { const s = fl ? 2 : 0; r.rect(px - 3, py - 22 - s, 6, 12 + s, '#f2c230'); r.rect(px - 1, py - 24 - s, 2, 8, '#fff6c0'); r.rect(px - 18, py - 30, 36, 28, 'rgba(255,220,120,0.18)'); } break; }
      case 'rain': { // parai drum under gathering clouds
        r.rect(px - 14, py - 6, 28, 16, '#b5532e'); r.rect(px - 16, py - 10, 32, 6, '#e8d0a0'); r.rect(px - 11, py + 2, 22, 2, '#f0c060'); r.rect(px + 12, py - 20 + (fl ? 2 : 0), 2, 14, '#8a5a3a');
        const k = Math.min(1, t / 4); for (let i = 0; i < 5; i++) r.rect(px - 40 + i * 20, py - 56 + Math.sin(t + i) * 2, 26, 8, `rgba(${120 - k * 30},${120 - k * 30},${135 - k * 20},0.9)`); break; }
      default: { // harvest: clay pot with rice froth
        r.rect(px - 14, py - 4, 28, 20, '#b5532e'); r.rect(px - 16, py - 8, 32, 6, '#c0623a'); r.rect(px - 11, py + 2, 22, 2, '#f0c060');
        r.rect(px - 15, py - 12 - rise, 30, 5 + rise, '#fff'); if (rise > 3) { r.rect(px - 8, py - 15 - rise, 10, 4, '#fff'); r.rect(px + 2, py - 16 - rise, 9, 5, '#f4f0e0'); } }
    }
  }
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
