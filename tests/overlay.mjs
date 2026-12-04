// Checks the web overlays are really visible on screen (not just present in the DOM): HUD, hint, dialogue, kolam board.
import { open } from './lib.mjs';
const s = await open(), bad = []; const ok = (n, c) => { console.log((c ? 'ok   ' : 'FAIL ') + n); if (!c) bad.push(n); };
const vis = id => s.G(i => { const e = document.getElementById(i), r = e.getBoundingClientRect(), c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && r.width > 20 && r.height > 8; }, id);
for (let i = 0; i < 4; i++) await s.tap('KeyE'); await s.sleep(300); if ((await s.top()) === 'HelpScene') await s.tap('Escape'); await s.sleep(400);
ok('dialogue box visible', await vis('dlg')); await s.talkOut(); await s.sleep(200);
ok('hearts and coins visible', (await vis('hearts')) && (await vis('coins')));
await s.G(() => { const w = __game.scenes[0]; w.player.x = 39 * 16; w.player.y = 15 * 16 + 4; }); await s.sleep(300);
ok('hint pill visible beside a kolam stone', await vis('hint'));
await s.tap('KeyE'); await s.sleep(300);
ok('kolam board opens from the side (not just facing it)', (await s.top()) === 'KolamScene' && (await vis('ksvg')) && (await vis('kclose')));
ok('no page errors', s.errors.length === 0); await s.close(); console.log(bad.length ? 'overlay FAILED' : 'overlay ok'); process.exit(bad.length ? 1 : 0);
