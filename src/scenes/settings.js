import { W, H } from '../renderer.js';
import { Menu, panel } from './menu.js';
import { saveSettings } from '../systems/settings.js';
import { fill } from '../systems/quests.js';
// Music and sound volume, screen shake, text speed, rhythm bonus.
export class SettingsScene {
  noHud = true; // hide the web overlays
  enter(game) {
    const s = game.settings, u = game.text.ui, apply = () => { game.audio.setVolumes(s.music, s.sound); game.renderer.shakeOn = s.shake; saveSettings(s); };
    const step = (k, d) => { s[k] = Math.max(0, Math.min(10, s[k] + d)); apply(); game.audio.sfx('blip'); };
    const tog = k => () => { s[k] = !s[k]; apply(); };
    const onoff = v => v ? u.on : u.off;
    this.menu = new Menu([
      { label: () => fill(u.music, { v: s.music }), left: () => step('music', -1), right: () => step('music', 1), select: () => { s.music = (s.music + 1) % 11; apply(); } },
      { label: () => fill(u.sound, { v: s.sound }), left: () => step('sound', -1), right: () => step('sound', 1), select: () => { s.sound = (s.sound + 1) % 11; apply(); } },
      { label: () => fill(u.shake, { v: onoff(s.shake) }), left: tog('shake'), right: tog('shake'), select: tog('shake') },
      { label: () => fill(u.textSpeed, { v: u.speeds[s.textSpeed] }), left: () => { s.textSpeed = (s.textSpeed + 2) % 3; apply(); }, right: () => { s.textSpeed = (s.textSpeed + 1) % 3; apply(); }, select: () => { s.textSpeed = (s.textSpeed + 1) % 3; apply(); } },
      { label: () => fill(u.rhythm, { v: onoff(s.rhythm) }), left: tog('rhythm'), right: tog('rhythm'), select: tog('rhythm') },
      { label: u.back, select: g => g.pop() },
    ], 60, 60, 16);
  }
  update(dt, game) { if (game.input.pressed('pause')) { game.pop(); return; } this.menu.update(game); }
  draw(r, game) {
    r.ctx.fillStyle = '#000a'; r.ctx.fillRect(0, 0, W, H); panel(r, 40, 20, W - 80, H - 40);
    r.text(game.text.ui.settingsTitle, 52, 40, '#d9b05a'); this.menu.draw(r);
  }
}
