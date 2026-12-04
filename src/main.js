import { Renderer } from './renderer.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { loadSettings } from './systems/settings.js';
import { TitleScene } from './scenes/title.js';
import { WorldScene } from './scenes/world.js';

const canvas = document.getElementById('game');
const game = { renderer: new Renderer(canvas), input: new Input(), audio: new AudioEngine(), settings: loadSettings(), scenes: [], debug: false, fps: 0, playTime: 0, slot: 1 };
game.input.attach(canvas, 320, 192);
game.push = s => { game.scenes.push(s); s.enter?.(game); };
game.pop = () => { const s = game.scenes.pop(); s?.leave?.(game); return s; };
game.text = await (await fetch('data/dialogue.json')).json();
game.kolams = await (await fetch('data/kolams.json')).json();
game.map = await (await fetch('data/lands/paddy.json')).json();
game.audio.setVolumes(game.settings.music, game.settings.sound); game.renderer.shakeOn = game.settings.shake;
game.startWorld = (slot, saved, look) => { game.scenes.length = 0; game.slot = slot; game.playTime = saved ? saved.playTime : 0; game.player = null; game.push(new WorldScene(game.map, saved, look)); };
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
