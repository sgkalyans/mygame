import { TILE, W, H } from '../renderer.js';
import { Player } from '../entities/player.js';
import { overlap, isSolid } from '../systems/collision.js';
import { playerAttacks, hurtPlayer, touchesPlayer } from '../systems/combat.js';
import { Enemy } from '../entities/enemy.js';
import { CrowKing } from '../entities/boss.js';
import { BREAKABLE, drawTile, drawObject, drawPickup, drawItem } from '../systems/tiles.js';
import { Npc } from '../entities/npc.js';
import { DialogueScene } from './dialogue.js';
import { PauseScene } from './pause.js';
import { KolamScene } from './kolam.js';
import { FestivalScene } from './festival.js';
import { elderLines, fill } from '../systems/quests.js';
import { writeSlot, snapshot } from '../systems/save.js';

const newState = look => ({ hearts: 3, maxHearts: 3, coins: 0, found: [], solved: [], quests: { main: 'none' }, metHorse: false, abilities: { spin: false },
  bossStarted: false, bossDefeated: false, restored: false, landsRestored: 0, drumPieces: 0, look });

export class WorldScene {
  constructor(map, saved, look) {
    this.map = map; this.saved = saved; this.look = look || 'boy'; this.tiles = map.rows.map(r => [...r]);
    this.objects = []; this.pickups = []; this.npcs = []; this.items = []; this.enemies = []; this.projectiles = []; this.fx = [];
    this.boss = null; this.respawnT = 0; this.time = 0; this.camTarget = null; this.zone = undefined; this.savedT = 0; this.lastSwing = 0;
  }
  enter(game) {
    const sv = this.saved, st = game.state = sv ? { ...newState(), ...sv.state } : newState(this.look);
    this.npcs = [...this.map.npcs, ...this.map.kolams.map(k => ({ ...k, kind: 'kolam' }))].map(n => new Npc(n, TILE));
    this.items = this.map.items.filter(i => !st.found.includes(i.id)).map(i => ({ id: i.id, x: i.x * TILE, y: i.y * TILE }));
    let n = 0;
    this.tiles.forEach((row, y) => row.forEach((t, x) => { if (BREAKABLE[t]) { this.objects.push({ id: n++, x: x * TILE, y: y * TILE, kind: BREAKABLE[t] }); row[x] = '.'; } }));
    this.enemies = this.map.enemies.map((e, i) => Object.assign(new Enemy(e, TILE), { id: i }));
    this.boss = new CrowKing(this.map.boss);
    const s = this.map.spawn; this.player = game.player = new Player(s.x * TILE, s.y * TILE); this.player.look = st.look;
    if (sv) { // restore the world as it was saved
      this.objects = this.objects.filter(o => sv.objects.includes(o.id)); this.enemies = this.enemies.filter(e => sv.enemies.includes(e.id));
      this.player.x = sv.player.x; this.player.y = sv.player.y; this.player.invuln = 1; st.bossStarted = false;
      for (const k of this.npcs) if (k.kind === 'kolam' && st.solved.includes(k.id)) { k.solved = true; for (const [x, y] of k.opens || []) this.tiles[y][x] = ','; }
      if (st.found.length >= 3 || st.bossDefeated) this.openGates('B');
      if (st.bossDefeated) { this.boss.dead = true; this.boss.state = 'dead'; }
    } else this.talk(game, this.npcs[0]);
  }
  save(game) { if (writeSlot(game.slot, snapshot(game, this))) { this.savedT = 1.8; game.audio.sfx('bell'); } }
  zoneAt(p) {
    const tx = Math.floor((p.x + 8) / TILE), ty = Math.floor((p.y + 10) / TILE);
    const z = this.map.zones.find(z => tx >= z.x0 && tx <= z.x1 && ty >= z.y0 && ty <= z.y1);
    return z ? z.id : tx >= 20 && tx <= 59 && ty >= 12 && ty <= 23 ? 'village' : 'fields';
  }
  say(game, name, lines, onEnd) { game.push(new DialogueScene(name, lines, onEnd)); }
  talk(game, npc) {
    if (npc.kind === 'kolam') return this.openKolam(game, npc);
    const d = game.text.npcs[npc.id], st = game.state; let lines, onEnd;
    if (npc.id === 'horse') { lines = st.metHorse ? d.repeat : d.intro; st.metHorse = true; }
    else if (npc.id === 'elder') { lines = elderLines(game); if (st.bossDefeated && !st.restored) onEnd = g => g.push(new FestivalScene(this)); }
    else lines = d.lines;
    this.say(game, d.name, lines, onEnd);
  }
  openKolam(game, k) {
    const ui = game.text.ui, st = game.state;
    if (st.solved.includes(k.id)) return this.say(game, null, [ui.already]);
    game.push(new KolamScene(game.kolams[k.puzzle], g => {
      st.solved.push(k.id); k.solved = true; g.audio.sfx('chime');
      for (const [x, y] of k.opens || []) this.tiles[y][x] = ',';
      const lines = [];
      if (k.opens?.length) { lines.push(ui.gateOpens); g.audio.sfx('gate'); }
      if (k.bonus) { st.maxHearts = Math.min(8, st.maxHearts + 1); st.hearts = st.maxHearts; lines.push(ui.bonusHeart); }
      this.say(g, null, lines);
    }));
  }
  nearestNpc(p) {
    const f = Math.abs(p.face.x) > Math.abs(p.face.y) ? { x: Math.sign(p.face.x), y: 0 } : { x: 0, y: Math.sign(p.face.y) || 1 };
    const cx = p.x + 8 + f.x * 12, cy = p.y + 10 + f.y * 12;
    return this.npcs.find(n => Math.abs(n.x + 8 - cx) < 14 && Math.abs(n.y + 8 - cy) < 14);
  }
  collect(game, it) {
    const st = game.state, ui = game.text.ui;
    this.items.splice(this.items.indexOf(it), 1); st.found.push(it.id); game.audio.sfx('chime');
    const lines = [fill(ui.found, { item: game.text.items[it.id] })];
    if (st.found.length === 3) { this.openGates('B'); lines.push(ui.allFound); }
    this.say(game, null, lines);
  }
  // Replace every gate tile of a type ('G' area gates, 'B' boss gate) with open path.
  openGates(type) { this.tiles.forEach(row => row.forEach((t, x) => { if (t === type) row[x] = ','; })); }
  update(dt, game) {
    this.time += dt; game.playTime += dt; if (this.savedT > 0) this.savedT -= dt;
    const p = this.player, st = game.state, inp = game.input;
    game.audio.setMusic(st.bossStarted && !st.bossDefeated ? 'battle' : st.restored ? 'full' : 'drone');
    if (inp.pressed('pause')) { game.push(new PauseScene(this)); return; }
    if (this.respawnT > 0) { this.respawnT -= dt; if (this.respawnT <= 0) this.respawn(game); return; }
    p.update(dt, inp, this, st.abilities);
    if (p.swingId !== this.lastSwing) { // a new swing: remember whether it landed on the drum beat
      this.lastSwing = p.swingId; game.audio.sfx('swing'); p.beatBonus = game.settings.rhythm && game.audio.onBeat();
      if (p.beatBonus) this.spark(p.x + 8, p.y - 4, '#f2c230');
    }
    playerAttacks(this, game);
    this.fight(dt, game);
    const zone = this.zoneAt(p);
    if (zone !== this.zone) { const first = this.zone === undefined; this.zone = zone; if (!first && !this.respawnT) this.save(game); } // auto-save on entering a new area
    if (inp.pressed('action')) { const n = this.nearestNpc(p); if (n) { this.talk(game, n); return; } }
    if (inp.pressed('debug2')) { this.openGates('G'); this.openGates('B'); st.abilities.spin = true; }
    const box = p.strikeBox;
    if (box) for (const o of [...this.objects]) if (overlap(box, { x: o.x + 2, y: o.y + 2, w: 12, h: 13 })) this.breakObject(o, game);
    const pb = p.hurtBox;
    for (const it of [...this.items]) if (overlap(pb, { x: it.x + 2, y: it.y + 2, w: 12, h: 12 })) { this.collect(game, it); return; }
    this.pickups = this.pickups.filter(k => {
      if (!overlap(pb, { x: k.x + 3, y: k.y + 3, w: 10, h: 10 })) return true;
      if (k.kind === 'coin') { st.coins++; game.audio.sfx('coin'); } else { st.hearts = Math.min(st.maxHearts, st.hearts + 1); game.audio.sfx('heart'); }
      return false;
    });
  }
  spark(x, y, c = '#fff') { this.fx.push({ x, y, t: 0.18, c }); }
  drop(x, y, game) {
    const r = Math.random(), st = game.state;
    if (r < 0.55) this.pickups.push({ x: x - 8, y: y - 8, kind: 'coin' });
    else if (r < 0.8 && st.hearts < st.maxHearts) this.pickups.push({ x: x - 8, y: y - 8, kind: 'heart' });
  }
  // Enemies, boss fight, feathers and effects.
  fight(dt, game) {
    const p = this.player, st = game.state, b = this.boss;
    for (const e of this.enemies) e.update(dt, this, game);
    for (const e of this.enemies) if (e.dead) { this.drop(e.x + 8, e.y + 8, game); game.audio.sfx('pop'); }
    this.enemies = this.enemies.filter(e => !e.dead);
    if (!st.bossStarted && !st.bossDefeated && p.x > 62 * TILE) { // entering the arena starts the fight; the gate shuts behind
      st.bossStarted = true; b.wake(); game.audio.sfx('conch'); for (const y of [17, 18]) this.tiles[y][60] = 'B';
    }
    b.update(dt, this, game);
    if (st.bossStarted && !b.dead && !this.bossHeart && b.hp <= b.maxHp / 2) { this.bossHeart = true; this.pickups.push({ x: 68 * TILE, y: 17 * TILE, kind: 'heart' }); } // mid-fight help
    if (b.dead && !st.bossDefeated) {
      st.bossDefeated = true; this.openGates('B'); game.audio.sfx('chime');
      for (let i = 0; i < 3; i++) this.pickups.push({ x: b.x + i * 12, y: b.y + 30, kind: 'heart' });
      for (let i = 0; i < 4; i++) this.pickups.push({ x: b.x + i * 8, y: b.y + 38, kind: 'coin' });
      this.say(game, null, game.text.ui.bossDown);
    }
    for (const f of this.projectiles) { // Grey Crow King's feathers
      f.x += f.vx * dt; f.y += f.vy * dt; f.life -= dt;
      if (isSolid(this, f.x + 3, f.y + 3)) f.life = 0;
      else if (touchesPlayer(this, { x: f.x, y: f.y, w: 6, h: 6 })) { hurtPlayer(this, game, 1, f.x, f.y); f.life = 0; }
    }
    this.projectiles = this.projectiles.filter(f => f.life > 0);
    for (const f of this.fx) f.t -= dt; this.fx = this.fx.filter(f => f.t > 0);
  }
  respawn(game) {
    const st = game.state, s = this.map.spawn, p = this.player;
    st.hearts = st.maxHearts; p.x = s.x * TILE; p.y = s.y * TILE; p.invuln = 1.5; p.kx = p.ky = 0;
    this.projectiles = []; this.bossHeart = false;
    if (st.bossStarted && !st.bossDefeated) { st.bossStarted = false; this.boss = new CrowKing(this.map.boss); this.openGates('B'); }
    this.say(game, null, game.text.ui.defeat);
  }
  breakObject(o, game) {
    this.objects.splice(this.objects.indexOf(o), 1); game.audio.sfx('pop');
    const r = Math.random(); // bushes and pots give coins or hearts
    if (r < 0.45) this.pickups.push({ x: o.x, y: o.y, kind: 'coin' });
    else if (r < 0.6 && game.state.hearts < game.state.maxHearts) this.pickups.push({ x: o.x, y: o.y, kind: 'heart' });
  }
  draw(r, game) {
    const { map, tiles } = this, p = this.player, st = game.state, ct = this.camTarget || { x: p.x + 8, y: p.y + 8 };
    r.follow(ct.x, ct.y, map.w * TILE, map.h * TILE);
    const x0 = Math.max(0, (r.cam.x / TILE) | 0), y0 = Math.max(0, (r.cam.y / TILE) | 0);
    for (let y = y0; y <= Math.min(map.h - 1, y0 + H / TILE + 1); y++)
      for (let x = x0; x <= Math.min(map.w - 1, x0 + W / TILE + 1); x++) drawTile(r, tiles[y][x], x, y);
    for (const o of this.objects) drawObject(r, o);
    for (const k of this.pickups) drawPickup(r, k, this.time);
    for (const it of this.items) drawItem(r, it, this.time);
    for (const n of this.npcs) n.draw(r);
    for (const e of this.enemies) e.draw(r, this.time);
    if (!this.boss.dead) this.boss.draw(r, this.time);
    for (const f of this.projectiles) { r.rect(f.x, f.y, 6, 6, '#2a2a34'); r.rect(f.x + 1, f.y + 1, 3, 3, '#8a8a96'); }
    p.draw(r);
    for (const f of this.fx) { r.rect(f.x - 5, f.y - 1, 10, 2, f.c); r.rect(f.x - 1, f.y - 5, 2, 10, f.c); }
    r.grey(st.restored ? 1 : 0.1); // unrestored land is drawn nearly grey; colour sweeps back with the festival
    this.hud(r, st, game);
    if (game.debug) r.text(game.text.debugHelp.slice(0, 52) + ' F3 gates', 4, H - 4, '#fff');
  }
  hud(r, st, game) {
    const c = r.ctx, b = this.boss;
    for (let i = 0; i < st.maxHearts; i++) { c.fillStyle = i < st.hearts ? '#e03a4a' : '#4a3a50'; c.fillRect(4 + i * 10, 4, 8, 7); }
    if (b && b.state !== 'sleep' && !b.dead) { c.fillStyle = '#000a'; c.fillRect(100, 18, 120, 8); c.fillStyle = '#e03a4a'; c.fillRect(101, 19, 118 * b.hp / b.maxHp, 6); r.text(game.text.ui.bossName, 100, 36); }
    c.fillStyle = '#f2c230'; c.fillRect(W - 40, 4, 7, 7); r.text(String(st.coins).padStart(3, '0'), W - 30, 11);
    for (let i = 0; i < 3; i++) { c.fillStyle = i < st.found.length ? '#f2c230' : '#4a3a50'; c.fillRect(W / 2 - 20 + i * 14, 4, 10, 10); }
    if (this.savedT > 0) r.text(game.text.ui.saved, W - 36, H - 6, '#d9b05a');
  }
}
