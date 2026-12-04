import { fill } from '../systems/quests.js';
// "Land restored" card shown after a festival (a web overlay in the page, like the prototype's end card).
export class RestoredScene {
  noHud = true;
  constructor(world) { this.world = world; this.t = 0; }
  enter(game) {
    const $ = id => document.getElementById(id), ui = game.text.ui.restored, name = this.world.T.name, last = game.state.land >= 4;
    $('endTitle').textContent = fill(ui.title, { name }); $('endBody').textContent = fill(last ? ui.finale : ui.body, { name }); $('endGo').textContent = ui.keep;
    $('endGo').onclick = () => { if (game.scenes[game.scenes.length - 1] === this) game.pop(); }; $('end').classList.add('on'); game.audio.sfx('fanfare');
  }
  leave() { document.getElementById('end').classList.remove('on'); }
  update(dt, game) { this.t += dt; if (this.t > 0.6 && (game.input.pressed('action') || game.input.pressed('pause'))) game.pop(); }
  draw(r) { r.ctx.fillStyle = '#0006'; r.ctx.fillRect(0, 0, 320, 192); }
}
