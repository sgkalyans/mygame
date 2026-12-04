// Web Audio: live-synthesised music (parai/thavil-style drums, reed-like lead, drone) and sound effects. No audio files.
// Modes: off | drone (grey land: thin drone only) | full (restored land: drums + melody) | battle (drums only, tense).
const THEMES = {
  paddy: { bpm: 108, root: 196, scale: [0, 1, 4, 5, 7, 8, 11],
    kick:  [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
    crack: [0,0,1,0, 1,0,0,1, 0,0,1,0, 1,0,1,0],
    soft:  [0,1,0,1, 0,1,0,0, 0,1,0,1, 0,0,0,1],
    battle: { kick: [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,1], crack: [0,0,1,0, 0,1,0,1, 0,0,1,0, 0,1,0,1], soft: [] },
    melody: [0,null,2,null, 4,null,3,2, 1,null,0,null, 2,null,null,null, 4,null,5,null, 7,null,5,4, 3,null,2,null, 0,null,null,null] },
  // Pasture Forest: steady, walking pulse
  forest: { bpm: 96, root: 174.6, scale: [0, 2, 3, 5, 7, 8, 10],
    kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,1], crack: [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,1,0,0], soft: [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    battle: { kick: [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,1,1,0], crack: [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,1,1], soft: [] },
    melody: [0,null,null,2, 3,null,2,null, 0,null,null,null, 4,null,3,2, 5,null,null,4, 3,null,2,null, 0,null,2,null, 0,null,null,null] },
  // Fishing Coast: rolling, swung feel
  coast: { bpm: 116, root: 220, scale: [0, 2, 4, 7, 9, 12, 14],
    kick:  [1,0,0,1, 0,0,1,0, 0,1,0,0, 1,0,0,0], crack: [0,0,1,0, 0,1,0,0, 1,0,0,1, 0,0,1,0], soft: [0,1,1,0, 0,1,1,0, 0,1,1,0, 0,1,1,0],
    battle: { kick: [1,0,0,1, 1,0,0,1, 1,0,0,1, 1,0,1,1], crack: [0,0,1,0, 0,1,0,1, 0,0,1,0, 1,0,1,0], soft: [] },
    melody: [0,null,1,2, 4,null,2,1, 0,null,1,null, 2,null,null,null, 3,null,4,null, 2,null,1,2, 0,null,null,1, 0,null,null,null] },
  // Misty Hills: slow and airy
  hills: { bpm: 72, root: 233, scale: [0, 1, 4, 7, 8, 12, 13],
    kick:  [1,0,0,0, 0,0,0,0, 0,0,1,0, 0,0,0,0], crack: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1], soft: [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    battle: { kick: [1,0,0,0, 1,0,0,0, 1,0,0,1, 1,0,0,0], crack: [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,1,0,1], soft: [] },
    melody: [0,null,null,null, 2,null,null,null, 4,null,null,3, 2,null,null,null, 1,null,null,null, 3,null,null,2, 0,null,null,null, null,null,null,null] },
  // Sunbaked Wasteland: sparse
  waste: { bpm: 88, root: 196, scale: [0, 1, 3, 5, 7, 8, 10],
    kick:  [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,1,0], crack: [0,0,0,0, 0,0,1,0, 0,0,0,0, 0,0,1,0], soft: [],
    battle: { kick: [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,0,1,1], crack: [0,0,1,0, 0,1,0,0, 0,0,1,0, 0,1,0,1], soft: [] },
    melody: [0,null,null,null, null,null,1,null, 0,null,null,null, 3,null,null,null, 4,null,null,null, null,null,3,null, 1,null,null,null, 0,null,null,null] },
  // Finale: bright and busy, all the drums at once
  finale: { bpm: 112, root: 196, scale: [0, 2, 4, 7, 9, 12, 14],
    kick:  [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,1,0,0], crack: [0,0,1,0, 1,0,0,1, 0,1,1,0, 1,0,1,1], soft: [1,1,0,1, 1,0,1,1, 1,1,0,1, 1,0,1,1],
    battle: { kick: [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,1], crack: [0,0,1,0, 0,1,0,1, 0,0,1,0, 0,1,0,1], soft: [] },
    melody: [4,null,5,null, 4,2,0,null, 2,null,4,null, 5,null,null,null, 4,null,5,null, 6,5,4,null, 2,null,0,null, 0,null,null,null] },
};
export class AudioEngine {
  constructor() { this.ctx = null; this.mode = 'off'; this.theme = 'paddy'; this.vol = { music: 7, sound: 8 }; this.running = false; this.step = 0; this.nextT = 0; this.t0 = 0; this.last = {}; }
  init() {
    if (this.ctx) return true;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
    const c = this.ctx = new C();
    this.master = c.createGain(); this.analyser = c.createAnalyser(); this.analyser.fftSize = 512;
    this.master.connect(this.analyser); this.analyser.connect(c.destination);
    this.musicBus = c.createGain(); this.sfxBus = c.createGain(); this.musicBus.connect(this.master); this.sfxBus.connect(this.master);
    const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = nb;
    this.droneGain = c.createGain(); this.droneGain.gain.value = 0; this.droneGain.connect(this.musicBus);
    for (const f of [98, 147]) { const o = c.createOscillator(), lp = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 280; o.connect(lp); lp.connect(this.droneGain); o.start(); }
    this.applyVolumes(); this.applyMode(); this.timer = setInterval(() => this.tick(), 25); return true;
  }
  resume() { if (this.init() && this.ctx.state === 'suspended') this.ctx.resume(); }
  setVolumes(music, sound) { this.vol = { music, sound }; this.applyVolumes(); }
  applyVolumes() { if (!this.ctx) return; this.musicBus.gain.value = this.vol.music / 10 * 0.8; this.sfxBus.gain.value = this.vol.sound / 10; this.master.gain.value = this.muted ? 0 : 0.8; }
  setMuted(m) { this.muted = m; this.applyVolumes(); }
  setMusic(mode, theme = 'paddy') { if (mode === this.mode && theme === this.theme) return; this.mode = mode; this.theme = theme; this.applyMode(); }
  applyMode() { if (!this.ctx) return; this.droneGain.gain.setTargetAtTime({ off: 0, drone: 0.1, full: 0.05, battle: 0.07 }[this.mode], this.ctx.currentTime, 0.3); }
  get rhythmic() { return this.mode === 'full' || this.mode === 'battle'; }
  level() { if (!this.analyser) return 0; const a = new Uint8Array(this.analyser.fftSize); this.analyser.getByteTimeDomainData(a); let s = 0; for (const v of a) s += (v - 128) ** 2; return Math.sqrt(s / a.length) / 128; }
  // Beat clock: the drum grid is scheduled from t0, so the beat is known exactly. True if "now" is within tol seconds of a beat.
  onBeat(tol = 0.09) {
    if (!this.running || !this.ctx) return false;
    const bl = 60 / THEMES[this.theme].bpm, ph = (((this.ctx.currentTime - this.t0) % bl) + bl) % bl;
    return ph < tol || bl - ph < tol;
  }
  tick() {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    if (!this.rhythmic) { this.running = false; return; }
    const th = THEMES[this.theme], sl = 60 / th.bpm / 4;
    if (this.running && this.nextT < c.currentTime - 0.3) this.running = false; // fell behind (tab was hidden): resync
    if (!this.running) { this.running = true; this.step = 0; this.nextT = c.currentTime + 0.06; this.t0 = this.nextT; }
    while (this.nextT < c.currentTime + 0.15) { this.playStep(th, this.step, this.nextT, sl); this.nextT += sl; this.step++; }
  }
  playStep(th, step, t, sl) {
    const s = step % 16, p = this.mode === 'battle' ? th.battle : th, accent = s % 4 === 0 ? 1 : 0.75;
    if (p.kick[s]) this.thump(t, 0.9 * accent);
    if (p.crack[s]) this.crack(t, 0.5);
    if (p.soft?.[s]) this.noiseBurst(t, 0.04, 0.12, 'highpass', 6000, 1, this.musicBus);
    if (this.mode === 'full') {
      const m = th.melody[step % 32]; if (m == null) return;
      let len = 1; while (len < 8 && th.melody[(step + len) % 32] == null) len++;
      this.reed(th.root * 2 * 2 ** ((th.scale[((m % 7) + 7) % 7] + 12 * Math.floor(m / 7)) / 12), t, len * sl * 0.95);
    }
  }
  // ---- voices ----
  env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  tone(type, f0, f1, t, dur, vol, bus = this.sfxBus, attack = 0.005) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    this.env(g, t, attack, vol, dur); o.connect(g); g.connect(bus); o.start(t); o.stop(t + attack + dur + 0.05);
  }
  noiseBurst(t, dur, vol, ftype, f, q, bus = this.sfxBus, f1) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; fl.type = ftype; fl.frequency.setValueAtTime(f, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur); fl.Q.value = q;
    this.env(g, t, 0.004, vol, dur); s.connect(fl); fl.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  thump(t, v) { this.tone('sine', 130, 48, t, 0.22, v, this.musicBus); }          // thavil-like low drum
  crack(t, v) { this.noiseBurst(t, 0.09, v, 'bandpass', 1900, 1.2, this.musicBus); this.tone('triangle', 420, 200, t, 0.07, v * 0.4, this.musicBus); } // parai-like stick crack
  reed(f, t, len) { // reed-like lead: saw through a lowpass with vibrato
    const c = this.ctx, o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 2; lfo.frequency.value = 5.5; lg.gain.value = f * 0.012;
    lfo.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.04); g.gain.setValueAtTime(0.07, t + Math.max(0.05, len - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.1);
    o.connect(lp); lp.connect(g); g.connect(this.musicBus); o.start(t); lfo.start(t); o.stop(t + len + 0.15); lfo.stop(t + len + 0.15);
  }
  // ---- sound effects ----
  sfx(name) {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    const t = c.currentTime; if (t - (this.last[name] || 0) < 0.04) return; this.last[name] = t;
    switch (name) {
      case 'swing': this.noiseBurst(t, 0.12, 0.25, 'bandpass', 700, 1, undefined, 2500); break;
      case 'hit': this.noiseBurst(t, 0.07, 0.5, 'bandpass', 1500, 1.5); this.tone('square', 220, 90, t, 0.09, 0.25); break;
      case 'hurt': this.tone('sawtooth', 320, 90, t, 0.28, 0.35); break;
      case 'pop': this.tone('sine', 650, 180, t, 0.14, 0.4); this.noiseBurst(t, 0.06, 0.2, 'highpass', 3000, 1); break;
      case 'coin': this.tone('square', 988, 988, t, 0.07, 0.18); this.tone('square', 1319, 1319, t + 0.07, 0.12, 0.18); break;
      case 'heart': [523, 659, 784].forEach((f, i) => this.tone('triangle', f, f, t + i * 0.07, 0.15, 0.3)); break;
      case 'chime': [880, 1320, 1760].forEach((f, i) => this.tone('sine', f, f, t + i * 0.09, 0.6, 0.28)); break;
      case 'chalk': this.noiseBurst(t, 0.09, 0.14, 'bandpass', 3200, 2); break;
      case 'bad': this.tone('square', 180, 120, t, 0.14, 0.2); break;
      case 'bell': [523, 1444, 2200].forEach((f, i) => this.tone('sine', f, f, t, 1.6 - i * 0.4, 0.3 / (i + 1))); break; // temple bell
      case 'conch': this.tone('sawtooth', 190, 235, t, 1.0, 0.3, this.sfxBus, 0.25); this.tone('square', 95, 118, t, 1.0, 0.15, this.sfxBus, 0.25); break;
      case 'thud': this.tone('sine', 90, 40, t, 0.3, 0.6); this.noiseBurst(t, 0.15, 0.2, 'lowpass', 400, 1); break;
      case 'whoosh': this.noiseBurst(t, 0.45, 0.3, 'bandpass', 300, 1, undefined, 1800); break;
      case 'gate': this.tone('sawtooth', 100, 55, t, 0.6, 0.25); this.noiseBurst(t, 0.4, 0.15, 'lowpass', 500, 1); break;
      case 'blip': this.tone('square', 660, 660, t, 0.05, 0.12); break;
      case 'fanfare': [392, 494, 587, 784].forEach((f, i) => this.reed(f, t + i * 0.18, i === 3 ? 1.2 : 0.2)); break;
    }
  }
}
