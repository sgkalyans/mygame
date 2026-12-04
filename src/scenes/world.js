import { TILE, W, H } from '../renderer.js';
import { Player } from '../entities/player.js';
import { isSolid } from '../systems/collision.js';

const COL = { '#': '#6b4a3a', '.': '#5f9e4a', ',': '#e0b040', '~': '#3a78b8', p: '#5f9e4a' };
export class WorldScene {
  constructor(map) { this.map = map; this.tiles = map.rows.map(r => [...r]); this.pots = []; }
  enter(game) {
    this.tiles.forEach((row, y) => row.forEach((t, x) => { if (t === 'p') this.pots.push({ x: x * TILE + 2, y: y * TILE + 2 }); }));
    this.player = game.player = new Player(3 * TILE, 3 * TILE);
  }
  update(dt, game) { this.player.update(dt, game.input, this); }
  draw(r, game) {
    const { map, tiles } = this, p = this.player;
    r.follow(p.x + 8, p.y + 8, map.w * TILE, map.h * TILE);
    const x0 = Math.max(0, (r.cam.x / TILE) | 0), y0 = Math.max(0, (r.cam.y / TILE) | 0);
    for (let y = y0; y <= Math.min(map.h - 1, y0 + H / TILE + 1); y++)
      for (let x = x0; x <= Math.min(map.w - 1, x0 + W / TILE + 1); x++) {
        r.rect(x * TILE, y * TILE, TILE, TILE, COL[tiles[y][x]] || '#000');
        if ((x + y) % 2 === 0 && tiles[y][x] === '.') r.rect(x * TILE + 4, y * TILE + 4, 2, 2, '#6fae58');
      }
    for (const pot of this.pots) r.rect(pot.x, pot.y, 12, 12, '#c0623a');
    p.draw(r);
    if (game.debug) r.text(game.text.debugHelp.slice(0, 52), 4, H - 4, '#fff');
  }
}
