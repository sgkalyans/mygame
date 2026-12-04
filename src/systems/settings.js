// Settings and storage helpers (localStorage, safe when storage is unavailable).
export const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
};
const DEFAULTS = { music: 7, sound: 8, shake: true, textSpeed: 1, rhythm: true, muted: false };
export const TEXT_CPS = [22, 40, 80];
export const loadSettings = () => ({ ...DEFAULTS, ...(store.get('fiveLands.settings') || {}) });
export const saveSettings = s => store.set('fiveLands.settings', s);
