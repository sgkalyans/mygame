// Web-text overlays on the game screen (crisp at any size): HUD pills, hint bubble, Sound button, dialogue box.
// The canvas draws the world; these are plain HTML elements fed from game state each frame. All text comes from dialogue.json.
import { saveSettings } from './systems/settings.js';
export function initUi(game) {
  const $ = id => document.getElementById(id), ui = game.text.ui, E = { hud: $('hud'), hearts: $('hearts'), coins: $('coins'), label: $('itemsLabel'), slots: $('slots'), hint: $('hint'), mute: $('mute'), dlg: $('dlg'), who: $('who'), txt: $('txt') };
  E.label.textContent = ui.hud.items;
  const cache = {}, set = (k, v, fn) => { if (cache[k] !== v) { cache[k] = v; fn(v); } };
  const toggleMute = () => { game.settings.muted = !game.settings.muted; game.audio.setMuted(game.settings.muted); saveSettings(game.settings); };
  game.toggleMute = toggleMute; E.mute.addEventListener('click', () => { game.audio.resume(); toggleMute(); });
  E.dlg.addEventListener('click', () => { game.input._tap = { x: 160, y: 96 }; }); // a click on the box advances like Action
  game.ui = {
    // Called every frame after drawing. The overlays show only over the world (not menus, cutscenes or full-screen scenes).
    frame() {
      const top = game.scenes[game.scenes.length - 1], world = game.scenes[0]?.map && game.scenes[0], st = game.state, show = !!world && !!st && !top.noHud && !top.opaque;
      E.hud.classList.toggle('on', show); E.mute.classList.toggle('on', show && !top.dialogue); E.hint.classList.toggle('on', show && !!world.hint && !top.dialogue);
      E.dlg.classList.toggle('on', !!top.dialogue);
      if (top.dialogue) { const d = top.dialogue(); set('who', d.who, v => { E.who.textContent = v || ''; E.who.style.display = v ? '' : 'none'; }); E.txt.textContent = d.text; E.dlg.querySelector('.more').style.display = d.done ? '' : 'none'; }
      if (!show) return;
      set('hearts', st.maxHearts + ':' + st.hearts, () => { E.hearts.innerHTML = Array.from({ length: st.maxHearts }, (_, i) => `<i class="${i < st.hearts ? '' : 'off'}"></i>`).join(''); });
      set('coins', st.coins, v => { E.coins.textContent = '● ' + v; });
      set('found', st.found.length, v => [...E.slots.children].forEach((b, i) => b.classList.toggle('on', i < v)));
      set('hint', world.hint || '', v => { E.hint.textContent = v; });
      set('mute', !!game.settings.muted, v => { E.mute.textContent = v ? ui.sound.off : ui.sound.on; });
    },
  };
}
