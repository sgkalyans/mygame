import { Renderer } from './renderer.js';
import { Input } from './input.js';
import { WorldScene } from './scenes/world.js';

const canvas = document.getElementById('game');
const game = { renderer: new Renderer(canvas), input: new Input(), scenes: [], debug: false, fps: 0 };
game.push = s => { game.scenes.push(s); s.enter?.(game); };
game.pop = () => { const s = game.scenes.pop(); s?.leave?.(game); return s; };

const dialogue = await (await fetch('data/dialogue.json')).json();
const map = await (await fetch('data/lands/paddy.json')).json();
game.text = dialogue;
game.kolams = await (await fetch('data/kolams.json')).json();
game.push(new WorldScene(map));
window.__game = game; // for headless tests

const STEP = 1 / 60; let acc = 0, last = performance.now(), frames = 0, fpsT = 0;
function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000); last = now; acc += dt;
  while (acc >= STEP) {
    game.input.update();
    if (game.input.pressed('debug')) game.debug = !game.debug;
    game.scenes[game.scenes.length - 1]?.update(STEP, game); acc -= STEP;
  }
  game.renderer.begin();
  for (const s of game.scenes) s.draw(game.renderer, game);
  game.renderer.finish();
  frames++; fpsT += dt; if (fpsT >= 1) { game.fps = frames; frames = 0; fpsT = 0; }
  if (game.debug) { const r = game.renderer, p = game.player; r.text(`FPS ${game.fps}` + (p ? ` pos ${p.x | 0},${p.y | 0}` : ''), 4, 10, '#ff0'); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
