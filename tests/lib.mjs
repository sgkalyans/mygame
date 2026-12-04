// Shared helpers for the browser tests: static server, headless Chromium page, key taps, and a "start a new game" routine.
import { createRequire } from 'node:module'; import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
export async function open({ mobile = false, throttle = 1, url, sw = false } = {}) {
  const srv = url ? null : await serve(0), base = url || srv.url;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext(mobile ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 960, height: 576 } });
  const page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  if (throttle > 1) { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle }); }
  await page.goto(base + (sw ? '' : (base.includes('?') ? '&' : '?') + 'nosw')); await page.waitForFunction(() => window.__game?.scenes.length > 0, null, { timeout: 15000 });
  const G = (f, a) => page.evaluate(f, a), sleep = ms => page.waitForTimeout(ms);
  const tap = async (k, ms = 60) => { await page.keyboard.down(k); await sleep(ms); await page.keyboard.up(k); await sleep(ms); };
  const top = () => G(() => __game.scenes[__game.scenes.length - 1].constructor.name);
  // Press Action until no dialogue is on top (stops at any other scene).
  const talkOut = async (max = 30) => { for (let i = 0; i < max && (await top()) === 'DialogueScene'; i++) await tap('KeyE'); };
  // Title -> Continue/New game -> slot 1 -> look; ends in the world with the intro dialogue finished.
  const newGame = async () => { for (let i = 0; i < 4; i++) await tap('KeyE'); await sleep(300); if ((await top()) === 'HelpScene') await tap('Escape'); await talkOut(); };
  return { ctx, page, G, sleep, tap, top, talkOut, newGame, errors, close: async () => { await browser.close(); srv?.close(); } };
}
