// Performance check in a mobile-sized viewport with the CPU slowed 4x (a mid-range phone is about that). Budget: at 4x slowdown the game
// should still average at least 30 frames per second and the 95th-percentile JS frame work must stay under 25 ms. Pass --throttle=N to change.
import { open } from './lib.mjs';
const throttle = Number((process.argv.find(a => a.startsWith('--throttle=')) || '--throttle=4').split('=')[1]);
const t = await open({ mobile: true, throttle }); const { G, sleep, tap } = t; let bad = 0;
const hold = async (k, ms) => { await t.page.keyboard.down(k); await sleep(ms); await t.page.keyboard.up(k); };
await t.newGame();
const measure = async (name, ms, act) => {
  await G(() => __game.perfReset()); const run = act ? act() : sleep(ms); await sleep(ms); await run;
  const r = await G(() => { const p = __game.perf, s = [...p.workSamples].sort((a, b) => a - b); return { n: p.n, avgWork: p.work / p.n, p95: s[Math.floor(s.length * .95)], maxWork: p.maxWork, avgGap: p.gap / p.n, slow: p.slow }; });
  const fps = 1000 / r.avgGap, ok = fps >= 30 && r.p95 <= 25; if (!ok) bad++;
  console.log(name.padEnd(22), `fps ${fps.toFixed(0).padStart(3)}  work avg ${r.avgWork.toFixed(1)} p95 ${r.p95.toFixed(1)} max ${r.maxWork.toFixed(1)} ms  slow frames ${r.slow}/${r.n}`, ok ? '' : '  <-- OVER BUDGET');
};
const walk = () => (async () => { for (let i = 0; i < 6; i++) { await hold('KeyD', 350); await hold('KeyS', 250); await hold('KeyA', 350); await hold('KeyW', 250); } })();
console.log(`mobile viewport, CPU ${throttle}x slower`);
await measure('overworld (grey land)', 3000, walk);
await G(() => { __game.state.restored = true; }); await measure('overworld (colour)', 3000, walk);
await G(() => { __game.state.restored = false; const w = __game.scenes[0]; w.openGates('G'); w.openGates('B'); const a = w.map.arena.start; __game.player.x = (a.x0 + 2) * 16; __game.player.y = (a.y0 + 4) * 16; });
await measure('boss fight', 4000, async () => { for (let i = 0; i < 12; i++) { await tap('KeyJ', 80); await hold('KeyD', 150); await tap('KeyJ', 80); await hold('KeyW', 150); } });
await G(() => { const st = __game.state; __game.startWorld(1, null, 'boy', { hearts: 6, maxHearts: 6, coins: 0, abilities: { spin: true, dash: true, swim: true, lamp: true }, landsRestored: 4, drumPieces: 4, look: 'boy', land: 4, finaleReady: false, champions: {}, goldenStick: false, kolamsDone: 0 }); });
await sleep(1200); await t.talkOut();
await G(() => { const z = __game.scenes[0].map.zones.find(z => z.dark); __game.player.x = (z.x0 + 3) * 16; __game.player.y = (z.y0 + 3) * 16; });
await measure('dark cave (lamp)', 3000, walk);
await G(async () => { const m = await import('./src/scenes/festival.js'); __game.state.bossDefeated = true; __game.push(new m.FestivalScene(__game.scenes[0])); });
await measure('festival cutscene', 6000);
await G(() => { while (__game.scenes.length > 1) __game.pop(); });
await G(async () => { const m = await import('./src/scenes/pallanguzhi.js'); __game.push(new m.PallanguzhiScene('Test', 3, () => {})); });
await measure('pallanguzhi board', 3000, async () => { for (let i = 0; i < 6; i++) { await tap('KeyE', 60); await sleep(400); } });
await G(() => { while (__game.scenes.length > 1) __game.pop(); });
await G(async () => { const m = await import('./src/scenes/ending.js'); __game.push(new m.EndingScene(__game.scenes[0])); });
for (const [n, at] of [['ending: pieces', 3], ['ending: vignette', 12], ['ending: night+fireworks', 34]]) { await G(a => { __game.scenes[__game.scenes.length - 1].t = a; }, at); await measure(n, 2500); }
if (t.errors.length) { console.log('page errors:', t.errors); bad++; }
await t.close(); console.log(bad ? `PERF FAILED (${bad})` : 'perf ok'); process.exit(bad ? 1 : 0);
