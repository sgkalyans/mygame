import { Renderer } from './renderer.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { loadSettings } from './systems/settings.js';
import { TitleScene } from './scenes/title.js';
import { WorldScene } from './scenes/world.js';
import { LAND_IDS } from './systems/lands.js';
import { buildPage } from './page.js';
import { initUi } from './ui.js';

const canvas = document.getElementById('game');
const game = { renderer: new Renderer(canvas), input: new Input(), audio: new AudioEngine(), settings: loadSettings(), scenes: [], debug: false, fps: 0, playTime: 0, slot: 1 };
game.input.attach(canvas, 320, 192);
game.push = s => { game.scenes.push(s); s.enter?.(game); };
game.pop = () => { const s = game.scenes.pop(); s?.leave?.(game); return s; };
game.text = await (await fetch('data/dialogue.json')).json();
game.kolams = await (await fetch('data/kolams.json')).json();
game.lands = {}; for (const id of LAND_IDS) game.lands[id] = await (await fetch(`data/lands/${id}.json`)).json();
buildPage(game.text.ui); initUi(game);
for (const [id, k] of [['btnA', 'hit'], ['btnB', 'dash'], ['btnX', 'talk'], ['btnP', 'pause']]) document.getElementById(id).textContent = game.text.ui.touch[k]; // touch button labels come from the text file
game.audio.muted = game.settings.muted; game.audio.setVolumes(game.settings.music, game.settings.sound); game.renderer.shakeOn = game.settings.shake;
game.startWorld = (slot, saved, look, carry) => {
  const land = saved ? saved.state.land : carry ? carry.land : 0;
  game.scenes.length = 0; game.slot = slot; game.playTime = saved ? saved.playTime : game.playTime || 0; game.player = null; game.map = game.lands[LAND_IDS[land]];
  game.push(new WorldScene(game.map, saved, look, carry));
};
game.nextLand = () => { // after a festival, walk the road to the next land (keeps hearts, coins, abilities)
  const st = game.state; if (st.land >= 4) return;
  game.startWorld(game.slot, null, st.look, { hearts: st.maxHearts, maxHearts: st.maxHearts, coins: st.coins, abilities: st.abilities, landsRestored: st.landsRestored, drumPieces: st.drumPieces, look: st.look, land: st.land + 1, finaleReady: false, champions: st.champions, goldenStick: st.goldenStick, kolamsDone: st.kolamsDone });
};
game.toTitle = () => { game.scenes.length = 0; game.renderer.sweep = null; game.push(new TitleScene()); };
addEventListener('keydown', () => game.audio.resume()); addEventListener('pointerdown', () => game.audio.resume());
game.toTitle();
window.__game = game; // for headless tests

const STEP = 1 / 60; let acc = 0, last = performance.now(), frames = 0, fpsT = 0;
// Frame-time instrumentation: game.perf holds the JS work per frame (update + draw) and the gap between frames. F2 shows it in debug view.
game.perf = { n: 0, work: 0, maxWork: 0, gap: 0, maxGap: 0, slow: 0, workSamples: [] };
game.perfReset = () => Object.assign(game.perf, { n: 0, work: 0, maxWork: 0, gap: 0, maxGap: 0, slow: 0, workSamples: [] });
function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000), t0 = performance.now(); last = now; acc += dt;
  while (acc >= STEP) {
    game.input.update();
    if (game.input.pressed('debug')) game.debug = !game.debug;
    game.scenes[game.scenes.length - 1]?.update(STEP, game); acc -= STEP;
  }
  game.renderer.tick(dt); game.renderer.begin();
  let from = game.scenes.length - 1; while (from > 0 && !game.scenes[from].opaque) from--; // skip scenes hidden under a full-screen one
  for (let i = from; i < game.scenes.length; i++) game.scenes[i].draw(game.renderer, game);
  game.ui.frame();
  const pf = game.perf, work = performance.now() - t0; pf.n++; pf.work += work; pf.maxWork = Math.max(pf.maxWork, work); pf.gap += dt * 1000; pf.maxGap = Math.max(pf.maxGap, dt * 1000); if (dt > 0.0251) pf.slow++; if (pf.workSamples.length < 4000) pf.workSamples.push(work);
  frames++; fpsT += dt; if (fpsT >= 1) { game.fps = frames; frames = 0; fpsT = 0; }
  if (game.debug) { const r = game.renderer, p = game.player; r.text(`FPS ${game.fps} work ${(game.perf.work / Math.max(1, game.perf.n)).toFixed(1)}ms` + (p ? ` pos ${p.x | 0},${p.y | 0}` : ''), 4, 22, '#ff0'); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// Offline play: a generated service worker caches all game files (tools/make_sw.js). Add ?nosw to the address to skip it.
if ('serviceWorker' in navigator && !location.search.includes('nosw')) navigator.serviceWorker.register('sw.js').catch(() => {});
