import { person, OUTFIT, horse } from '../systems/art.js';
// Non-player characters (16x16 cells), drawn by code. Pass the world clock so they can idle.
export class Npc {
  constructor(def, tile) { Object.assign(this, def); this.x = def.x * tile; this.y = def.y * tile; }
  draw(r, time = 0) {
    const { x, y } = this, down = { x: 0, y: 1 };
    if (this.kind === 'kolam') { // stone slab with a small kolam diamond; gold once solved
      r.rect(x + 3, y + 14, 10, 2, '#0004'); r.rect(x + 1, y + 4, 14, 11, '#8a8090'); r.rect(x + 2, y + 5, 12, 9, '#a8a0b0');
      const c = this.solved ? '#f2c230' : '#f4f0e0'; r.rect(x + 7, y + 6, 2, 7, c); r.rect(x + 4, y + 9, 8, 2, c);
      if (!this.solved) { // pulsing ring and bobbing arrow so unsolved stones stand out, even in the grey world
        const p = (Math.sin(time * 4) + 1) / 2, b = Math.round(Math.sin(time * 5) * 2), k = p > 0.5 ? '#ffffff' : '#fff8c0';
        r.rect(x - 1, y + 3, 18, 1, k); r.rect(x - 1, y + 15, 18, 1, k); r.rect(x - 1, y + 3, 1, 13, k); r.rect(x + 16, y + 3, 1, 13, k);
        for (let i = 0; i < 4; i++) { r.rect(x + 4 + i, y - 8 + b + i, 8 - i * 2, 1, '#000'); r.rect(x + 5 + i, y - 8 + b + i, 6 - i * 2, 1, k); }
      }
      return;
    }
    if (this.kind === 'horse') return horse(r, x - 6, y + 10);
    if (this.kind === 'villager') return person(r, x, y, { hair: '#2a1a1a', skin: '#8a5a3a', top: this.color || '#c0392b', bot: '#f4efe4', shawl: '#f0c060' }, down, false, time);
    if (this.kind === 'champion') { // pallanguzhi champion: coloured wrap, gold shawl, a little board at their feet
      person(r, x, y, { hair: '#2a1a1a', skin: '#8a5a3a', top: this.color || '#2a6a8a', bot: '#f4efe4', shawl: '#f2c230' }, down, false, time);
      r.rect(x + 1, y + 13, 14, 3, '#6b3f22'); for (let i = 0; i < 4; i++) r.rect(x + 2 + i * 3, y + 14, 2, 1, '#e8d8a8'); return;
    }
    person(r, x, y, OUTFIT[this.kind] || OUTFIT.elder, down, false, time);
  }
}
