// Non-player characters drawn from simple code shapes (16x16).
export class Npc {
  constructor(def, tile) { Object.assign(this, def); this.x = def.x * tile; this.y = def.y * tile; }
  draw(r) {
    const { x, y } = this;
    r.rect(x + 3, y + 14, 10, 2, '#0004');
    if (this.kind === 'kolam') { // stone slab with a small kolam diamond; gold once solved
      r.rect(x + 1, y + 4, 14, 11, '#8a8090'); r.rect(x + 2, y + 5, 12, 9, '#a8a0b0');
      const c = this.solved ? '#f2c230' : '#f4f0e0'; r.rect(x + 7, y + 6, 2, 7, c); r.rect(x + 4, y + 9, 8, 2, c); return;
    }
    if (this.kind === 'villager') { // quest giver in a coloured wrap
      r.rect(x + 4, y + 3, 8, 11, this.color || '#c0392b'); r.rect(x + 5, y, 6, 5, '#8a5a3a'); r.rect(x + 5, y - 1, 6, 2, '#2a1a1a'); r.rect(x + 7, y + 7, 2, 7, '#f0c060'); return;
    }
    if (this.kind === 'champion') { // pallanguzhi champion: coloured wrap, gold headband, a little board at their feet
      r.rect(x + 4, y + 3, 8, 11, this.color || '#2a6a8a'); r.rect(x + 5, y, 6, 5, '#8a5a3a'); r.rect(x + 5, y - 1, 6, 2, '#2a1a1a'); r.rect(x + 5, y + 1, 6, 1, '#f2c230');
      r.rect(x + 1, y + 13, 14, 3, '#6b3f22'); for (let i = 0; i < 4; i++) r.rect(x + 2 + i * 3, y + 14, 2, 1, '#e8d8a8'); return;
    }
    if (this.kind === 'horse') { // clay guardian horse, terracotta
      r.rect(x + 1, y + 6, 13, 8, '#b5532e'); r.rect(x + 9, y + 1, 5, 7, '#c0623a'); r.rect(x + 12, y + 2, 2, 2, '#fff'); r.rect(x + 2, y + 13, 2, 3, '#8a3a1a'); r.rect(x + 11, y + 13, 2, 3, '#8a3a1a'); r.rect(x, y + 5, 3, 3, '#f0c060');
    } else {
      const robe = this.kind === 'elder' ? '#e07a2a' : '#f0f0e8', hair = '#e8e8e8';
      r.rect(x + 4, y + 3, 8, 11, robe); r.rect(x + 5, y, 6, 5, '#8a5a3a'); r.rect(x + 5, y - 1, 6, 2, hair);
      if (this.kind === 'grandmother') r.rect(x + 3, y + 9, 10, 2, '#c0392b'); else r.rect(x + 7, y + 6, 2, 8, '#f0c060');
    }
  }
}
