// Touch smoke test in a phone-sized viewport: the on-screen buttons exist with labels from the text file, Menu opens the pause menu,
// the stick moves the wanderer, and a pallanguzhi cup can be tapped.
import { open } from './lib.mjs';
const t = await open({ mobile: true }); const { page, G, sleep } = t; let bad = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) bad++; };
await t.newGame();
const labels = await G(() => ['btnA', 'btnB', 'btnX', 'btnP'].map(i => document.getElementById(i).textContent)); ok(labels.every(Boolean) && labels.join() === 'Strike,Dash,Action,Menu', 'button labels from dialogue.json: ' + labels);
const box = async id => (await page.locator('#' + id).boundingBox()), c = b => [b.x + b.width / 2, b.y + b.height / 2];
const p0 = await G(() => ({ x: __game.player.x, y: __game.player.y })), sb = await box('stick'), [sx, sy] = c(sb);
const cdp = await page.context().newCDPSession(page); // drag the stick right with a real touch
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sx + sb.width * .4, y: sy }] }); await sleep(600);
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
const p1 = await G(() => ({ x: __game.player.x, y: __game.player.y })); ok(p1.x - p0.x > 20, `stick moves the wanderer (${Math.round(p1.x - p0.x)} px)`);
await page.touchscreen.tap(...c(await box('btnP'))); await sleep(300); ok((await t.top()) === 'PauseScene', 'Menu button opens the pause menu');
await G(() => __game.pop());
await G(async () => { const m = await import('./src/scenes/pallanguzhi.js'); __game.push(new m.PallanguzhiScene('Test', 1, () => {})); }); await sleep(300);
const cv = await box('game'), cup = (i, row) => [cv.x + (52 + i * 36) / 320 * cv.width, cv.y + (row ? 128 : 80) / 192 * cv.height];
await page.touchscreen.tap(...cup(2, 1)); await sleep(300); ok(await G(() => __game.scenes[__game.scenes.length - 1].cur) === 2, 'first tap selects a cup (preview)'); await page.touchscreen.tap(...cup(2, 1)); await sleep(300); ok(await G(() => __game.scenes[__game.scenes.length - 1].mode) === 'anim', 'tapping a cup sows it');
ok(t.errors.length === 0, 'no page errors'); await t.close(); console.log(bad ? 'TOUCH FAILED' : 'touch ok'); process.exit(bad ? 1 : 0);
