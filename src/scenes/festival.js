import { W, H, TILE } from '../renderer.js';
import { DialogueScene } from './dialogue.js';
// Harvest Festival cutscene: villagers gather, the rice pot boils over, colour sweeps back across the land.
const POT = { x: 30 * TILE, y: 18 * TILE }, SARI = ['#c0392b', '#2f8a5a', '#d9a020', '#3a78b8', '#a04a9a', '#e07a2a'];
export class FestivalScene {
  constructor(world) { this.world = world; this.t = 0; this.petals = []; this.foam = []; this.done = false; this.cue = {}; }
  enter(game) {
    const w = this.world, p = w.player; p.x = 27 * TILE; p.y = 18 * TILE - 6; p.face = { x: 1, y: 0 }; w.camTarget = { x: POT.x, y: POT.y };
    this.vill = Array.from({ length: 10 }, (_, i) => ({ a: i / 10 * Math.PI * 2, col: SARI[i % SARI.length], seed: Math.random() * 6 }));
  }
  update(dt, game) {
    this.t += dt; const t = this.t, w = this.world, a = game.audio;
    if (t > 1.2 && !this.cue.music) { this.cue.music = 1; a.sfx('conch'); }
    if (t > 2.2 && !this.cue.fan) { this.cue.fan = 1; a.sfx('fanfare'); a.setMusic('full'); }
    if (t > 2.5 && t < 4.2 && Math.random() < 0.5) this.foam.push({ x: POT.x + (Math.random() - .5) * 18, y: POT.y - 8, vy: -20 - Math.random() * 30, vx: (Math.random() - .5) * 30, life: 1 });
    if (t >= 4 && !this.cue.boil) { this.cue.boil = 1; a.sfx('pop'); game.renderer.shake(2, 0.4); for (let i = 0; i < 30; i++) this.foam.push({ x: POT.x + (Math.random() - .5) * 20, y: POT.y - 8, vy: -50 - Math.random() * 60, vx: (Math.random() - .5) * 90, life: 1.5 }); }
    if (t >= 4.5 && t < 8.5) { game.renderer.sweepX = (t - 4.5) / 4 * (W + 20) - 10; if (Math.random() < 0.8) this.petals.push({ x: game.renderer.cam.x + Math.random() * W, y: game.renderer.cam.y - 4, vy: 25 + Math.random() * 20, vx: (Math.random() - .5) * 20, c: ['#f06a8a', '#f2c230', '#fff'][Math.floor(Math.random() * 3)] }); }
    for (const f of this.foam) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 90 * dt; f.life -= dt; }
    for (const f of this.petals) { f.x += f.vx * dt + Math.sin(t * 3 + f.y) * 0.3; f.y += f.vy * dt; }
    this.foam = this.foam.filter(f => f.life > 0); this.petals = this.petals.filter(f => f.y < game.renderer.cam.y + H + 8);
    if (t >= 8.5 && !this.done) {
      this.done = true; const st = game.state;
      st.restored = true; st.landsRestored = 1; st.abilities.spin = true; st.maxHearts = Math.min(8, st.maxHearts + 1); st.hearts = st.maxHearts; st.drumPieces = 1; st.quests.main = 'done';
      game.renderer.sweepX = null; w.camTarget = null; game.audio.sfx('chime');
      game.push(new DialogueScene(null, game.text.ui.festival, g => { g.pop(); w.save(g, true); }));
    }
  }
  draw(r, game) {
    const c = r.ctx, t = this.t, bar = Math.min(14, t * 20);
    // big clay pot with rice froth
    const px = POT.x, py = POT.y, rise = Math.min(1, Math.max(0, (t - 2.5) / 1.5)) * 6;
    r.rect(px - 14, py - 4, 28, 20, '#b5532e'); r.rect(px - 16, py - 8, 32, 6, '#c0623a'); r.rect(px - 11, py + 2, 22, 2, '#f0c060');
    r.rect(px - 15, py - 12 - rise, 30, 5 + rise, '#fff'); if (rise > 3) { r.rect(px - 8, py - 15 - rise, 10, 4, '#fff'); r.rect(px + 2, py - 16 - rise, 9, 5, '#f4f0e0'); }
    for (const v of this.vill) { // villagers gather and dance round the pot
      const k = Math.min(1, t / 1.2), rad = 150 - 106 * k, a = v.a + (t > 1.2 ? (t - 1.2) * 0.5 : 0), x = POT.x + Math.cos(a) * rad - 8, y = POT.y + Math.sin(a) * rad * 0.7 - 8 + Math.abs(Math.sin(t * 6 + v.seed)) * -3;
      r.rect(x + 3, y + 14, 10, 2, '#0004'); r.rect(x + 4, y + 3, 8, 11, v.col); r.rect(x + 5, y, 6, 5, '#8a5a3a'); r.rect(x + 5, y - 1, 6, 2, '#2a1a1a');
      if (t > 1.5) r.rect(x + (Math.floor(t * 4) % 2 ? 1 : 12), y + 2, 3, 3, '#8a5a3a'); // raised arm
    }
    for (const f of this.foam) r.rect(f.x - 2, f.y - 2, 4, 4, '#fff');
    for (const f of this.petals) r.rect(f.x, f.y, 3, 2, f.c);
    if (t > 1.4 && t < 4.4) r.text(game.text.ui.festivalElder, 20, H - 20, '#fff');
    c.fillStyle = '#000'; c.fillRect(0, 0, W, bar); c.fillRect(0, H - bar, W, bar);
  }
}
