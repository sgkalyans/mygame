import { TILE, W, H } from '../renderer.js';
import { Player } from '../entities/player.js';
import { overlap } from '../systems/collision.js';
import { BREAKABLE, drawTile, drawObject, drawPickup } from '../systems/tiles.js';

export class WorldScene {
  constructor(map) { this.map = map; this.tiles = map.rows.map(r => [...r]); this.objects = []; this.pickups = []; this.time = 0; }
  enter(game) {
    game.state = { hearts: 3, maxHearts: 3, coins: 0, items: 0 };
    this.tiles.forEach((row, y) => row.forEach((t, x) => {
      if (BREAKABLE[t]) { this.objects.push({ x: x * TILE, y: y * TILE, kind: BREAKABLE[t] }); row[x] = '.'; }
    }));
    const s = this.map.spawn;
    this.player = game.player = new Player(s.x * TILE, s.y * TILE);
  }
  // Replace every gate tile of a type ('G' area gates, 'B' boss gate) with open path.
  openGates(type) { this.tiles.forEach(row => row.forEach((t, x) => { if (t === type) row[x] = ','; })); }
  update(dt, game) {
    this.time += dt;
    const p = this.player, st = game.state, inp = game.input;
    p.update(dt, inp, this);
    if (inp.pressed('debug2')) { this.openGates('G'); this.openGates('B'); }
    const box = p.strikeBox;
    if (box) for (const o of [...this.objects]) if (overlap(box, { x: o.x + 2, y: o.y + 2, w: 12, h: 13 })) this.breakObject(o, game);
    const pb = { x: p.x + 4, y: p.y + 4, w: 8, h: 11 };
    this.pickups = this.pickups.filter(k => {
      if (!overlap(pb, { x: k.x + 3, y: k.y + 3, w: 10, h: 10 })) return true;
      if (k.kind === 'coin') st.coins++; else st.hearts = Math.min(st.maxHearts, st.hearts + 1);
      return false;
    });
  }
  breakObject(o, game) {
    this.objects.splice(this.objects.indexOf(o), 1);
    const r = Math.random(); // bushes and pots give coins or hearts
    if (r < 0.45) this.pickups.push({ x: o.x, y: o.y, kind: 'coin' });
    else if (r < 0.6 && game.state.hearts < game.state.maxHearts) this.pickups.push({ x: o.x, y: o.y, kind: 'heart' });
  }
  draw(r, game) {
    const { map, tiles } = this, p = this.player;
    r.follow(p.x + 8, p.y + 8, map.w * TILE, map.h * TILE);
    const x0 = Math.max(0, (r.cam.x / TILE) | 0), y0 = Math.max(0, (r.cam.y / TILE) | 0);
    for (let y = y0; y <= Math.min(map.h - 1, y0 + H / TILE + 1); y++)
      for (let x = x0; x <= Math.min(map.w - 1, x0 + W / TILE + 1); x++) drawTile(r, tiles[y][x], x, y);
    for (const o of this.objects) drawObject(r, o);
    for (const k of this.pickups) drawPickup(r, k, this.time);
    p.draw(r);
    this.hud(r, game.state);
    if (game.debug) r.text(game.text.debugHelp.slice(0, 52) + ' F3 gates', 4, H - 4, '#fff');
  }
  hud(r, st) {
    const c = r.ctx;
    for (let i = 0; i < st.maxHearts; i++) { c.fillStyle = i < st.hearts ? '#e03a4a' : '#4a3a50'; c.fillRect(4 + i * 10, 4, 8, 7); }
    c.fillStyle = '#f2c230'; c.fillRect(W - 40, 4, 7, 7); r.text(String(st.coins).padStart(3, '0'), W - 30, 11);
    for (let i = 0; i < 3; i++) { c.fillStyle = i < st.items ? '#f2c230' : '#4a3a50'; c.fillRect(W / 2 - 20 + i * 14, 4, 10, 10); }
  }
}
