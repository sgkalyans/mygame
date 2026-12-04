import { TILE, W, H } from '../renderer.js';
import { Player } from '../entities/player.js';
import { overlap } from '../systems/collision.js';
import { playerAttacks } from '../systems/combat.js';
import { fight, respawn } from '../systems/fight.js';
import { Enemy } from '../entities/enemy.js';
import { Boss } from '../entities/boss.js';
import { BREAKABLE, PAL, drawTile, drawObject, drawPickup, drawItem } from '../systems/tiles.js';
import { Npc } from '../entities/npc.js';
import { setEnv } from '../systems/art.js';
import { DialogueScene } from './dialogue.js';
import { PauseScene } from './pause.js';
import { KolamScene } from './kolam.js';
import { FestivalScene } from './festival.js';
import { PallanguzhiScene } from './pallanguzhi.js';
import { EndingScene } from './ending.js';
import { LEVELS, LAPSE } from '../pallanguzhi/rules.js';
import { elderLines, sideQuestLines, fill } from '../systems/quests.js';
import { LAND_IDS } from '../systems/lands.js';
import { writeSlot, snapshot } from '../systems/save.js';
import { saveSettings } from '../systems/settings.js';

const newState = look => ({ hearts: 3, maxHearts: 3, coins: 0, found: [], solved: [], quests: { main: 'none' }, sq: {}, sqGot: {}, metHorse: false,
  abilities: { spin: false, dash: false, swim: false, lamp: false }, bossStarted: false, bossDefeated: false, restored: false, landsRestored: 0, drumPieces: 0, look, land: 0, champions: {}, goldenStick: false, ended: false, kolamsDone: 0 });

export class WorldScene {
  constructor(map, saved, look, carry) {
    this.map = map; this.saved = saved; this.carry = carry; this.look = look || 'boy'; this.tiles = map.rows.map(r => [...r]); this.pal = PAL[map.id];
    this.objects = []; this.pickups = []; this.npcs = []; this.items = []; this.sqItems = []; this.enemies = []; this.projectiles = []; this.fx = [];
    this.boss = null; this.respawnT = 0; this.time = 0; this.camTarget = null; this.zone = undefined; this.dark = false; this.savedT = 0; this.lastSwing = 0; this.bannerT = 0;
  }
  enter(game) {
    const sv = this.saved, id = this.map.id;
    const st = game.state = sv ? { ...newState(), ...sv.state } : this.carry ? { ...newState(), ...this.carry } : newState(this.look);
    st.land = LAND_IDS.indexOf(id); game.map = this.map; this.T = game.T = game.text.land[id];
    this.abilities = st.abilities; this.roadOpen = st.restored;
    this.npcs = [...this.map.npcs, ...this.map.kolams.map(k => ({ ...k, kind: 'kolam' }))].map(n => new Npc(n, TILE));
    this.items = this.map.items.filter(i => !st.found.includes(i.id)).map(i => ({ ...i, x: i.x * TILE, y: i.y * TILE }));
    this.sqItems = this.map.sqItems.map(i => ({ ...i, x: i.x * TILE, y: i.y * TILE }));
    let n = 0;
    this.tiles.forEach((row, y) => row.forEach((t, x) => { if (BREAKABLE[t]) { this.objects.push({ id: n++, x: x * TILE, y: y * TILE, kind: BREAKABLE[t] }); row[x] = '.'; } }));
    this.enemies = this.map.enemies.map((e, i) => Object.assign(new Enemy(e, TILE, st.land >= 3 ? 1 : 0), { id: i }));
    this.boss = new Boss(this.map.boss);
    const s = this.map.spawn; this.player = game.player = new Player(s.x * TILE, s.y * TILE); this.player.look = st.look; this.player.gold = st.goldenStick;
    if (sv) { // restore the world as it was saved
      this.objects = this.objects.filter(o => sv.objects.includes(o.id)); this.enemies = this.enemies.filter(e => sv.enemies.includes(e.id));
      this.player.x = sv.player.x; this.player.y = sv.player.y; this.player.invuln = 1; st.bossStarted = false;
      for (const k of this.npcs) if (k.kind === 'kolam' && st.solved.includes(k.id)) { k.solved = true; for (const { x, y } of k.opens || []) this.tiles[y][x] = ','; }
      if (st.found.length >= 3 || st.bossDefeated) this.openGates('B');
      if (st.bossDefeated) { this.boss.dead = true; this.boss.state = 'dead'; }
    } else { this.talk(game, this.npcs[0]); if (this.carry) { this.bannerT = 3; this.save(game); } }
  }
  save(game) { if (writeSlot(game.slot, snapshot(game, this))) { this.savedT = 1.8; game.audio.sfx('bell'); } }
  tileAt(px, py) { return this.tiles[Math.floor(py / TILE)]?.[Math.floor(px / TILE)]; }
  zoneAt(p) {
    const tx = Math.floor((p.x + 8) / TILE), ty = Math.floor((p.y + 10) / TILE), h = this.map.hub;
    return this.map.zones.find(z => tx >= z.x0 && tx <= z.x1 && ty >= z.y0 && ty <= z.y1) || { id: tx >= h.x0 && tx <= h.x1 && ty >= h.y0 && ty <= h.y1 ? 'village' : 'fields' };
  }
  say(game, name, lines, onEnd) { game.push(new DialogueScene(name, lines, onEnd)); }
  talk(game, npc) {
    if (npc.kind === 'kolam') return this.openKolam(game, npc);
    if (npc.kind === 'champion') return this.meetChampion(game, npc);
    const d = this.T.npcs[npc.id], st = game.state; let lines, onEnd;
    if (npc.id === 'horse') {
      if (st.finaleReady && !st.ended && d.finale) { lines = d.finale; onEnd = g => g.push(new EndingScene(this)); }
      else if (st.ended && d.after) lines = d.after; else { lines = st.metHorse ? d.repeat : d.intro; st.metHorse = true; }
    }
    else if (npc.id === 'elder') { lines = elderLines(game); if (st.bossDefeated && !st.restored) onEnd = g => g.push(new FestivalScene(this)); }
    else if (npc.kind === 'villager') lines = sideQuestLines(game, npc.id);
    else lines = d.lines;
    this.say(game, d.name, lines, onEnd);
  }
  // The village champion plays pallanguzhi. The first win pays coins; beating all five champions gives the golden stick.
  meetChampion(game, npc) {
    const d = this.T.npcs.champion, st = game.state, ui = game.text.ui, id = this.map.id, beaten = st.champions[id];
    this.say(game, d.name, beaten ? d.again : d.start, g => g.push(new PallanguzhiScene(d.name, LEVELS[st.land], (gg, res) => {
      const lines = [...d[res]];
      if (res === 'win' && !beaten) {
        const pay = 10 + 5 * st.land; st.coins += pay; st.champions[id] = true; lines.push(fill(ui.pallanguzhi.pay, { n: pay }));
        if (LAND_IDS.every(l => st.champions[l]) && !st.goldenStick) { st.goldenStick = true; this.player.gold = true; lines.push(ui.pallanguzhi.golden); gg.audio.sfx('fanfare'); }
      }
      this.say(gg, d.name, lines);
    }, LAPSE[st.land])));
  }
  openKolam(game, k) {
    const ui = game.text.ui, st = game.state;
    if (st.solved.includes(k.id)) return this.say(game, null, [ui.already]);
    game.push(new KolamScene(game.kolams[k.puzzle], g => {
      st.solved.push(k.id); st.kolamsDone++; k.solved = true; g.audio.sfx('chime');
      for (const { x, y } of k.opens || []) this.tiles[y][x] = ',';
      const lines = [];
      if (k.opens?.length) { lines.push(ui.gateOpens); g.audio.sfx('gate'); }
      if (k.bonus) { st.maxHearts = Math.min(8, st.maxHearts + 1); st.hearts = st.maxHearts; lines.push(ui.bonusHeart); }
      this.say(g, null, lines);
    }, st.abilities.lamp));
  }
  nearestNpc(p) {
    const f = Math.abs(p.face.x) > Math.abs(p.face.y) ? { x: Math.sign(p.face.x), y: 0 } : { x: 0, y: Math.sign(p.face.y) || 1 };
    const cx = p.x + 8 + f.x * 12, cy = p.y + 10 + f.y * 12;
    return this.npcs.find(n => Math.abs(n.x + 8 - cx) < 14 && Math.abs(n.y + 8 - cy) < 14);
  }
  collect(game, it) {
    const st = game.state, ui = game.text.ui;
    this.items.splice(this.items.indexOf(it), 1); st.found.push(it.id); game.audio.sfx('chime');
    const lines = [fill(ui.found, { item: this.T.items[it.id] })];
    if (st.found.length === 3) { this.openGates('B'); lines.push(ui.allFound); }
    this.say(game, null, lines);
  }
  collectQuestItem(game, it) {
    const st = game.state; st.sqGot[it.id] = true; game.audio.sfx('chime');
    this.say(game, null, [fill(game.text.ui.found, { item: this.T.npcs[it.id].itemName })]);
  }
  // Replace every gate tile of a type ('G' area gates, 'B' boss gate) with open path.
  openGates(type) { this.tiles.forEach(row => row.forEach((t, x) => { if (t === type) row[x] = ','; })); }
  update(dt, game) {
    this.time += dt; game.playTime += dt; if (this.savedT > 0) this.savedT -= dt; if (this.bannerT > 0) this.bannerT -= dt;
    const p = this.player, st = game.state, inp = game.input; this.roadOpen = st.restored;
    game.audio.setMusic(st.bossStarted && !st.bossDefeated ? 'battle' : st.restored ? 'full' : 'drone', this.map.id);
    const tp = inp.tap, sb = this.soundBox; if (inp.pressed('mute') || (tp && sb && tp.x >= sb.x && tp.x <= sb.x + sb.w && tp.y >= sb.y && tp.y <= sb.y + sb.h)) { game.settings.muted = !game.settings.muted; game.audio.setMuted(game.settings.muted); saveSettings(game.settings); }
    if (inp.pressed('pause')) { game.push(new PauseScene(this)); return; }
    if (this.respawnT > 0) { this.respawnT -= dt; if (this.respawnT <= 0) respawn(this, game); return; }
    p.update(dt, inp, this, st.abilities);
    if (p.justDashed) { p.justDashed = false; game.audio.sfx('whoosh'); }
    if (p.swingId !== this.lastSwing) { // a new swing: remember whether it landed on the drum beat
      this.lastSwing = p.swingId; game.audio.sfx('swing'); p.beatBonus = game.settings.rhythm && game.audio.onBeat();
      if (p.beatBonus) this.spark(p.x + 8, p.y - 4, '#f2c230');
    }
    playerAttacks(this, game);
    fight(this, dt, game);
    const zone = this.zoneAt(p); this.dark = !!zone.dark;
    if (zone.id !== this.zone) { const first = this.zone === undefined; this.zone = zone.id; if (!first && !this.respawnT) this.save(game); } // auto-save on entering a new area
    if (st.restored && st.land < 4 && this.map.exit?.some(e => e.x === Math.floor((p.x + 8) / TILE) && e.y === Math.floor((p.y + 10) / TILE))) { game.nextLand(); return; }
    if (inp.pressed('action')) { const n = this.nearestNpc(p); if (n) { this.talk(game, n); return; } }
    if (inp.pressed('debug2')) { this.openGates('G'); this.openGates('B'); st.abilities.spin = true; }
    const box = p.strikeBox;
    if (box) for (const o of [...this.objects]) if (overlap(box, { x: o.x + 2, y: o.y + 2, w: 12, h: 13 })) this.breakObject(o, game);
    const pb = p.hurtBox;
    for (const it of [...this.items]) if (overlap(pb, { x: it.x + 2, y: it.y + 2, w: 12, h: 12 })) { this.collect(game, it); return; }
    for (const it of this.sqItems) if (st.sq[it.id] === 'active' && !st.sqGot[it.id] && overlap(pb, { x: it.x + 2, y: it.y + 2, w: 12, h: 12 })) { this.collectQuestItem(game, it); return; }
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
  breakObject(o, game) {
    this.objects.splice(this.objects.indexOf(o), 1); game.audio.sfx('pop');
    const r = Math.random(); // bushes and pots give coins or hearts
    if (r < 0.45) this.pickups.push({ x: o.x, y: o.y, kind: 'coin' });
    else if (r < 0.6 && game.state.hearts < game.state.maxHearts) this.pickups.push({ x: o.x, y: o.y, kind: 'heart' });
  }
  draw(r, game) {
    const { map, tiles, pal } = this, p = this.player, st = game.state, ct = this.camTarget || { x: p.x + 8, y: p.y + 8 };
    r.follow(ct.x, ct.y, map.w * TILE, map.h * TILE);
    setEnv(this.time, tiles);
    const x0 = Math.max(0, (r.cam.x / TILE) | 0), y0 = Math.max(0, (r.cam.y / TILE) | 0);
    for (let y = y0; y <= Math.min(map.h - 1, y0 + H / TILE + 1); y++)
      for (let x = x0; x <= Math.min(map.w - 1, x0 + W / TILE + 1); x++) drawTile(r, tiles[y][x], x, y, pal, st.restored);
    for (const o of this.objects) drawObject(r, o);
    for (const k of this.pickups) drawPickup(r, k, this.time);
    for (const it of this.items) drawItem(r, it, this.time);
    for (const it of this.sqItems) if (st.sq[it.id] === 'active' && !st.sqGot[it.id]) drawItem(r, it, this.time, true);
    for (const n of this.npcs) { n.draw(r, this.time); if (this.alert(n, st)) { const by = n.y - 15 + Math.sin(this.time * 5) * 1.5; r.rect(n.x + 7, by, 2, 5, '#f2b632'); r.rect(n.x + 7, by + 7, 2, 2, '#f2b632'); } }
    for (const e of this.enemies) e.draw(r, this.time);
    if (!this.boss.dead) this.boss.draw(r, this.time);
    for (const f of this.projectiles) { r.rect(f.x, f.y, 6, 6, '#2a2a34'); r.rect(f.x + 1, f.y + 1, 3, 3, '#8a8a96'); }
    p.draw(r);
    for (const f of this.fx) { r.rect(f.x - 5, f.y - 1, 10, 2, f.c); r.rect(f.x - 1, f.y - 5, 2, 10, f.c); }
    r.grey(st.restored ? 1 : 0.1); // unrestored land is drawn nearly grey; colour sweeps back with the festival
    if (this.dark) this.drawDark(r, p, st.abilities.lamp);
    this.hud(r, st, game);
    if (game.debug) r.text(game.text.debugHelp.slice(0, 52) + ' F3 gates', 4, H - 4, '#fff');
  }
  // Dark cave: a small circle of light around the wanderer, a bigger one with the lamp.
  drawDark(r, p, lamp) {
    const o = this.darkCanvas ??= Object.assign(document.createElement('canvas'), { width: W, height: H }), g = o.getContext('2d'), px = p.x + 8 - r.cam.x, py = p.y + 10 - r.cam.y, rad = lamp ? 84 : 40;
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(8,6,22,0.94)'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-out'; const gr = g.createRadialGradient(px, py, rad * 0.3, px, py, rad); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    r.ctx.drawImage(o, 0, 0);
  }
  pill(x, y, w, h = 11) { const c = this.player && this.ctxR; c.fillStyle = 'rgba(20,12,6,0.68)'; c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, h / 2) : c.rect(x, y, w, h); c.fill(); }
  heart(c, x, y, on) { c.fillStyle = on ? '#e0413a' : '#5b4f47'; c.fillRect(x, y, 2, 2); c.fillRect(x + 4, y, 2, 2); c.fillRect(x - 1, y + 1, 8, 2); c.fillRect(x, y + 3, 6, 1); c.fillRect(x + 1, y + 4, 4, 1); c.fillRect(x + 2, y + 5, 2, 1); }
  // Does this character have something new to say? Shown as a bobbing "!" above them.
  alert(n, st) {
    if (n.id === 'elder') return st.quests.main === 'none' || (st.found.length >= 3 && !st.bossStarted && !st.bossDefeated) || (st.bossDefeated && !st.restored);
    if (n.kind === 'villager') return !st.sq[n.id] || (st.sq[n.id] === 'active' && st.sqGot[n.id]);
    if (n.id === 'horse') return !st.metHorse || (st.finaleReady && !st.ended);
    return false;
  }
  hud(r, st, game) {
    const c = r.ctx, b = this.boss, p = this.player, ui = game.text.ui; this.ctxR = c; c.font = '8px monospace';
    this.pill(4, 3, 8 + st.maxHearts * 9); for (let i = 0; i < st.maxHearts; i++) this.heart(c, 9 + i * 9, 5, i < st.hearts);
    if (st.abilities.dash) { c.fillStyle = '#4a3a50'; c.fillRect(6, 16, 30, 3); c.fillStyle = '#9ec8f0'; c.fillRect(6, 16, 30 * (1 - Math.max(0, p.dashCd)), 3); }
    const lab = ui.hud.items, lw = c.measureText(lab).width, pw = lw + 52, px = (W - pw) / 2; this.pill(px, 3, pw);
    r.text(lab, px + 8, 11, '#fffaf0'); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(px + lw + 17 + i * 12, 8.5, 4, 0, 7); c.fillStyle = i < st.found.length ? '#f2b632' : 'rgba(0,0,0,0)'; c.fill(); c.strokeStyle = '#f2b632'; c.lineWidth = 1.5; c.stroke(); }
    if (b && b.state !== 'sleep' && !b.dead) { c.fillStyle = '#000a'; c.fillRect(100, 18, 120, 8); c.fillStyle = '#e03a4a'; c.fillRect(101, 19, 118 * b.hp / b.maxHp, 6); r.text(this.T.boss.name, 100, 36); }
    this.pill(W - 46, 3, 42); c.fillStyle = '#f2c230'; c.fillRect(W - 41, 5.5, 6, 6); r.text(String(st.coins).padStart(3, '0'), W - 31, 11, '#fffaf0');
    const snd = game.settings.muted ? ui.sound.off : ui.sound.on, sw = c.measureText(snd).width + 10; this.soundBox = { x: W - sw - 4, y: 17, w: sw, h: 11 }; this.pill(W - sw - 4, 17, sw); r.text(snd, W - sw + 1, 25, '#d8d0e8');
    const hn = game.scenes[game.scenes.length - 1] === this && !this.respawnT && this.nearestNpc(p); // "E: Talk" hint beside people and stones
    if (hn && !(hn.kind === 'kolam' && hn.solved)) { const touch = game.input.touch, k = hn.kind === 'kolam' ? 'kolam' : hn.kind === 'champion' ? 'play' : 'talk', t = ui.hint[k + (touch ? 'Touch' : '')], tw = c.measureText(t).width + 14; this.pill((W - tw) / 2, H - 70, tw, 12); r.text(t, (W - tw) / 2 + 7, H - 61, '#fffaf0'); }
    if (this.savedT > 0) r.text(game.text.ui.saved, W - 36, H - 6, '#d9b05a');
    if (this.bannerT > 0) { c.font = 'bold 12px monospace'; c.fillStyle = `rgba(255,255,255,${Math.min(1, this.bannerT)})`; const t = fill(game.text.ui.landIntro, { n: st.land + 1, name: this.T.name }); c.fillText(t, (W - c.measureText(t).width) / 2, 60); }
    if (this.carry && this.time < 0.8) { c.fillStyle = `rgba(0,0,0,${1 - this.time / 0.8})`; c.fillRect(0, 0, W, H); }
  }
}
