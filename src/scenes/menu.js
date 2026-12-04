// A vertical text menu: arrows/stick + Action, or tap/click. Items: { label, select, left, right, disabled }.
export class Menu {
  constructor(items, x, y, gap = 16) { this.items = items; this.x = x; this.y = y; this.gap = gap; this.sel = Math.max(0, items.findIndex(i => !i.disabled)); }
  update(game) {
    const i = game.input, n = i.nav, len = this.items.length;
    if (n.y) { let k = 0; do this.sel = (this.sel + n.y + len) % len; while (this.items[this.sel].disabled && ++k < len); game.audio.sfx('blip'); }
    const it = this.items[this.sel];
    if (n.x < 0) it.left?.(game); if (n.x > 0) it.right?.(game);
    if ((i.pressed('action') || i.pressed('attack')) && !it.disabled) { game.audio.sfx('blip'); it.select?.(game); }
    const t = i.tap;
    if (t) for (let k = 0; k < len; k++) if (t.y >= this.y + k * this.gap - 10 && t.y < this.y + k * this.gap + this.gap - 10 && t.x > this.x - 20 && t.x < this.x + 220) {
      this.sel = k; const c = this.items[k]; if (!c.disabled) (c.select || c.right)?.(game);
    }
  }
  draw(r) {
    this.items.forEach((it, k) => {
      const label = typeof it.label === 'function' ? it.label() : it.label;
      r.text((k === this.sel ? '> ' : '  ') + label, this.x, this.y + k * this.gap, it.disabled ? '#6a607a' : k === this.sel ? '#f2c230' : '#fff');
    });
  }
}
export const panel = (r, x, y, w, h) => { const c = r.ctx; c.fillStyle = '#1b1530'; c.fillRect(x, y, w, h); c.strokeStyle = '#d9b05a'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, w - 2, h - 2); };
