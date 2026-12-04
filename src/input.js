// Unified input: keyboard, gamepad, touch. Exposes axis + button states.
const KEYS = {
  left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
  attack: ['KeyJ', 'Space'], dash: ['KeyK', 'ShiftLeft', 'ShiftRight'],
  action: ['KeyE', 'Enter'], pause: ['Escape', 'KeyP'], debug: ['F2'], debug2: ['F3'], undo: ['KeyZ', 'Backspace'], reset: ['KeyR'], mute: ['KeyM'],
};
export class Input {
  constructor() {
    this.down = new Set(); this.prev = {}; this.cur = {};
    this.touchAxis = { x: 0, y: 0 }; this.touchBtn = {}; this.hit = new Set(); this.touchHit = {}; // hit/touchHit: presses shorter than one frame still count once
    addEventListener('keydown', e => { this.down.add(e.code); this.hit.add(e.code); if (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'F2' || e.code === 'F3') e.preventDefault(); });
    addEventListener('keyup', e => this.down.delete(e.code));
    addEventListener('blur', () => this.down.clear());
    this._initTouch();
  }
  // Taps/clicks in game coordinates (for menus). Read input.tap during update.
  attach(canvas, W, H) {
    canvas.addEventListener('pointerdown', e => { const r = canvas.getBoundingClientRect(); this.touch = e.pointerType === 'touch'; this._tap = { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; });
  }
  _initTouch() {
    const stick = document.getElementById('stick'), knob = document.getElementById('knob');
    if (!stick) return;
    const move = e => {
      const r = stick.getBoundingClientRect();
      let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
      this.touchAxis = { x: dx, y: dy };
      knob.style.transform = `translate(${dx * r.width * 0.25}px,${dy * r.height * 0.25}px)`;
    };
    const end = () => { this.touchAxis = { x: 0, y: 0 }; knob.style.transform = ''; };
    stick.addEventListener('pointerdown', e => { stick.setPointerCapture(e.pointerId); move(e); });
    stick.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') move(e); });
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
    for (const [id, name] of [['btnA', 'attack'], ['btnB', 'dash'], ['btnX', 'action'], ['btnP', 'pause']]) {
      const b = document.getElementById(id);
      b.addEventListener('pointerdown', () => { this.touchBtn[name] = true; this.touchHit[name] = true; });
      const up = () => { this.touchBtn[name] = false; };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
    }
  }
  _pad() { const p = (navigator.getGamepads?.() || []).find(Boolean); return p || null; }
  // Call once per fixed update.
  update() {
    this.tap = this._tap || null; this._tap = null;
    this.prev = this.cur; const c = {};
    const kd = n => KEYS[n].some(k => this.down.has(k) || this.hit.has(k));
    let x = (kd('right') ? 1 : 0) - (kd('left') ? 1 : 0), y = (kd('down') ? 1 : 0) - (kd('up') ? 1 : 0);
    const p = this._pad();
    let pad = {};
    if (p) {
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      if (Math.hypot(ax, ay) > 0.25) { x += ax; y += ay; }
      if (p.buttons[14]?.pressed) x -= 1; if (p.buttons[15]?.pressed) x += 1;
      if (p.buttons[12]?.pressed) y -= 1; if (p.buttons[13]?.pressed) y += 1;
      pad = { attack: p.buttons[0]?.pressed, dash: p.buttons[1]?.pressed, action: p.buttons[2]?.pressed, pause: p.buttons[9]?.pressed };
    }
    x += this.touchAxis.x; y += this.touchAxis.y;
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    this.axis = { x, y };
    const q = v => Math.abs(v) > 0.5 ? Math.sign(v) : 0, nx = q(x), ny = q(y); // edge-triggered 8-way nav
    this.nav = (nx !== this._nx || ny !== this._ny) ? { x: nx, y: ny } : { x: 0, y: 0 }; this._nx = nx; this._ny = ny;
    for (const n of ['attack', 'dash', 'action', 'pause', 'debug', 'debug2', 'undo', 'reset', 'mute']) c[n] = kd(n) || !!pad[n] || !!this.touchBtn[n] || !!this.touchHit[n];
    this.cur = c; this.hit.clear(); this.touchHit = {};
  }
  held(n) { return !!this.cur[n]; }
  pressed(n) { return !!this.cur[n] && !this.prev[n]; }
  released(n) { return !this.cur[n] && !!this.prev[n]; }
}
