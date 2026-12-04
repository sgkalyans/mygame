import { Renderer } from './renderer.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { loadSettings } from './systems/settings.js';
import { TitleScene } from './scenes/title.js';
import { WorldScene } from './scenes/world.js';
import { LAND_IDS } from './systems/lands.js';

const canvas = document.getElementById('game');
const game = { renderer: new Renderer(canvas), input: new Input(), audio: new AudioEngine(), settings: loadSettings(), scenes: [], debug: false, fps: 0, playTime: 0, slot: 1 };
game.input.attach(canvas, 320, 192);
game.push = s => { game.scenes.push(s); s.enter?.(game); };
game.pop = () => { const s = game.scenes.pop(); s?.leave?.(game); return s; };
game.text = await (await fetch('data/dialogue.json')).json();
game.kolams = await (await fetch('data/kolams.json')).json();
game.lands = {}; for (const id of LAND_IDS) game.lands[id] = await (await fetch(`data/lands/${id}.json`)).json();
game.audio.setVolumes(game.settings.music, game.settings.sound); game.renderer.shakeOn = game.settings.shake;
game.startWorld = (slot, saved, look, carry) => {
  const land = saved ? saved.state.land : carry ? carry.land : 0;
  game.scenes.length = 0; game.slot = slot; game.playTime = saved ? saved.playTime : game.playTime || 0; game.player = null; game.map = game.lands[LAND_IDS[land]];
  game.push(new WorldScene(game.map, saved, look, carry));
};
game.nextLand = () => { // after a festival, walk the road to the next land (keeps hearts, coins, abilities)
  const st = game.state; if (st.land >= 4) return;
  game.startWorld(game.slot, null, st.look, { hearts: st.maxHearts, maxHearts: st.maxHearts, coins: st.coins, abilities: st.abilities, landsRestored: st.landsRestored, drumPieces: st.drumPieces, look: st.look, land: st.land + 1, finaleReady: false });
};
game.toTitle = () => { game.scenes.length = 0; game.renderer.sweepX = null; game.push(new TitleScene()); };
addEventListener('keydown', () => game.audio.resume()); addEventListener('pointerdown', () => game.audio.resume());
game.toTitle();
window.__game = game; // for headless tests

const STEP = 1 / 60; let acc = 0, last = performance.now(), frames = 0, fpsT = 0;
function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000); last = now; acc += dt;
  while (acc >= STEP) {
    game.input.update();
    if (game.input.pressed('debug')) game.debug = !game.debug;
    game.scenes[game.scenes.length - 1]?.update(STEP, game); acc -= STEP;
  }
  game.renderer.tick(dt); game.renderer.begin();
  for (const s of game.scenes) s.draw(game.renderer, game);
  frames++; fpsT += dt; if (fpsT >= 1) { game.fps = frames; frames = 0; fpsT = 0; }
  if (game.debug) { const r = game.renderer, p = game.player; r.text(`FPS ${game.fps}` + (p ? ` pos ${p.x | 0},${p.y | 0}` : ''), 4, 22, '#ff0'); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
