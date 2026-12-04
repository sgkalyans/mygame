// Offline check: load once online (service worker installs), go offline, reload, and make sure the game still starts and can be played.
import { open } from './lib.mjs'; import fs from 'node:fs';
const t = await open({ sw: true }); let bad = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) bad++; };
await t.page.evaluate(() => navigator.serviceWorker.ready); await t.sleep(1500);
const cached = await t.G(async () => { const ks = await caches.keys(); return { keys: ks, n: ks.length ? (await (await caches.open(ks[0])).keys()).length : 0, controlled: !!navigator.serviceWorker.controller }; });
const expected = JSON.parse(fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8').match(/FILES = (\[.*?\]);/)[1]).length;
ok(cached.keys.length === 1 && cached.n === expected, `cache holds ${cached.n} of ${expected} files (${cached.keys[0]})`); ok(cached.controlled, 'service worker controls the page');
await t.ctx.setOffline(true); await t.page.reload(); await t.page.waitForFunction(() => window.__game?.scenes.length > 0, null, { timeout: 15000 });
ok(true, 'page reloaded while offline');
await t.newGame(); const st = await t.G(() => ({ scene: __game.scenes[0].constructor.name, land: __game.map.id, text: !!__game.text.land.paddy, kolams: Object.keys(__game.kolams).length }));
ok(st.scene === 'WorldScene' && st.land === 'paddy' && st.text && st.kolams >= 25, 'new game starts offline: ' + JSON.stringify(st));
await t.G(async () => { const m = await import('./src/scenes/ending.js'); __game.push(new m.EndingScene(__game.scenes[0])); }); await t.sleep(500);
ok((await t.top()) === 'EndingScene', 'late scenes (loaded on demand) also work offline');
ok(t.errors.length === 0, 'no page errors' + (t.errors.length ? ': ' + t.errors[0] : ''));
await t.close(); console.log(bad ? 'OFFLINE FAILED' : 'offline ok'); process.exit(bad ? 1 : 0);
