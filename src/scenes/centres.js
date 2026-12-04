// Festival centrepieces (one per land), shared by the festival cutscene and the ending.
export function drawCentre(r, kind, px, py, t) {
  const rise = Math.min(1, Math.max(0, (t - 2.5) / 1.5)) * 6, fl = Math.floor(t * 8) % 2;
  switch (kind) {
    case 'cattle': { // painted ox with a bell garland
      r.rect(px - 16, py - 8, 30, 16, '#f4f0e0'); r.rect(px + 10, py - 14, 10, 12, '#f4f0e0'); r.rect(px + 8, py - 18, 3, 6, '#f2c230'); r.rect(px + 18, py - 18, 3, 6, '#f2c230'); r.rect(px - 14, py + 8, 4, 8, '#e8e0d0'); r.rect(px + 6, py + 8, 4, 8, '#e8e0d0');
      r.rect(px - 10, py - 8, 8, 6, '#e03a4a'); r.rect(px + 2, py - 4, 7, 6, '#3a9ad8'); r.rect(px + 6, py - 12, 14, 3, '#f06a8a'); for (let i = 0; i < 4; i++) r.rect(px + 7 + i * 3, py - 9 - (i % 2 + fl) * (t > 2.5 ? 1 : 0), 2, 3, '#f2c230'); break; }
    case 'sea': { // decorated boat with flags
      r.rect(px - 22, py - 2, 44, 8, '#8a5a3a'); r.rect(px - 26, py - 6, 8, 6, '#8a5a3a'); r.rect(px + 18, py - 6, 8, 6, '#8a5a3a'); r.rect(px - 22, py + 1, 44, 2, '#e0603a'); r.rect(px - 1, py - 26, 2, 24, '#6b4a3a');
      for (let i = 0; i < 6; i++) r.rect(px - 20 + i * 8, py - 10 - Math.sin(t * 5 + i) * 1, 5, 4, ['#e0603a', '#f2c230', '#3a9ad8'][i % 3]); r.rect(px + 1, py - 26, 14, 8, '#f4f0e0'); break; }
    case 'lamps': { // great lamp on a stand
      r.rect(px - 8, py + 4, 16, 12, '#8a8aa0'); r.rect(px - 12, py - 4, 24, 8, '#c9a24a'); r.rect(px - 8, py - 10, 16, 6, '#e0b84a');
      if (t > 2.4) { const s = fl ? 2 : 0; r.rect(px - 3, py - 22 - s, 6, 12 + s, '#f2c230'); r.rect(px - 1, py - 24 - s, 2, 8, '#fff6c0'); r.rect(px - 18, py - 30, 36, 28, 'rgba(255,220,120,0.18)'); } break; }
    case 'rain': { // parai drum under gathering clouds
      r.rect(px - 14, py - 6, 28, 16, '#b5532e'); r.rect(px - 16, py - 10, 32, 6, '#e8d0a0'); r.rect(px - 11, py + 2, 22, 2, '#f0c060'); r.rect(px + 12, py - 20 + (fl ? 2 : 0), 2, 14, '#8a5a3a');
      const k = Math.min(1, t / 4); for (let i = 0; i < 5; i++) r.rect(px - 40 + i * 20, py - 56 + Math.sin(t + i) * 2, 26, 8, `rgba(${120 - k * 30},${120 - k * 30},${135 - k * 20},0.9)`); break; }
    default: { // harvest: clay pot with rice froth
      r.rect(px - 14, py - 4, 28, 20, '#b5532e'); r.rect(px - 16, py - 8, 32, 6, '#c0623a'); r.rect(px - 11, py + 2, 22, 2, '#f0c060');
      r.rect(px - 15, py - 12 - rise, 30, 5 + rise, '#fff'); if (rise > 3) { r.rect(px - 8, py - 15 - rise, 10, 4, '#fff'); r.rect(px + 2, py - 16 - rise, 9, 5, '#f4f0e0'); } }
  }
}
