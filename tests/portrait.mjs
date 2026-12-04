// Phone in portrait: the page text stays, the game sits in the frame, and the controls are under it (like the prototype).
import { createRequire } from 'node:module'; import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'); const srv = await serve(0), b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) bad++; };
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(srv.url + '?nosw'); await p.waitForFunction(() => window.__game?.scenes.length > 0); await p.waitForTimeout(500);
const box = id => p.locator('#' + id).boundingBox(), vis = id => p.locator('#' + id).isVisible();
const screen = await box('screen'), stick = await box('stick'), A = await box('btnA'), title = await box('pTitle');
ok(await vis('pTitle') && await vis('pGoal') && await vis('pHow'), 'page text visible'); ok(screen.width > 320 && Math.abs(screen.width / screen.height - 5 / 3) < 0.05, `game screen is 5:3 (${Math.round(screen.width)}x${Math.round(screen.height)})`);
ok(stick.y > screen.y + screen.height && A.y > screen.y + screen.height, 'stick and buttons are below the game'); ok(stick.x + stick.width < 390 && A.x + A.width <= 390, 'controls fit the width');
const cv = await box('game'); ok(Math.abs(cv.width - screen.width) < 2, 'canvas fills the frame');
ok(errs.length === 0, 'no page errors'); await b.close(); srv.close(); console.log(bad ? 'PORTRAIT FAILED' : 'portrait ok'); process.exit(bad ? 1 : 0);
