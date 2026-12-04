// Full automated playthrough in headless Chromium: all five lands (kolams, side quests, items, pallanguzhi champion, boss, festival),
// the golden stick, the ending, and a save/continue round trip. A bot drives the real game objects with a mock input device.
import { open } from './lib.mjs';
const t = await open(); const res = await t.page.evaluate(async () => {
    const g = __game, m = await import('/src/kolam/checker.js'), rules = await import('/src/pallanguzhi/rules.js'), TILE = 16, DT = 1 / 60;
    const mock = { axis: { x: 0, y: 0 }, nav: { x: 0, y: 0 }, tap: null, P: new Set(), H: new Set(), pressed(n) { return this.P.has(n); }, held(n) { return this.H.has(n); }, released() { return false; }, update() {} };
    const real = g.input; g.input = mock; const top = () => g.scenes[g.scenes.length - 1], world = () => g.scenes[0];
    const advance = () => { for (let i = 0; i < 80 && top().constructor.name === 'DialogueScene'; i++) { const d = top(); d.t = 9999; mock.P.add('action'); d.update(DT, g); mock.P.clear(); } };
    const near = (n) => { const p = g.player; p.x = n.x - 14; p.y = n.y; p.face = { x: 1, y: 0 }; };
    const out = [];
    // new game on land 1, then follow the festival chain through all 5 lands
    g.playTime = 0; g.startWorld(1, null, 'boy'); advance();
    for (let L = 0; L < 5; L++) {
      const w = world(), st = g.state, r = { land: w.map.id }; if (st.land !== L) { out.push({ fail: 'land index ' + st.land + ' != ' + L }); break; }
      advance();
      // elder gives the main quest
      near(w.npcs.find(n => n.id === 'elder')); w.talk(g, w.npcs.find(n => n.id === 'elder')); advance(); r.quest = st.quests.main;
      // kolams
      r.kolams = 0; const pre = w.map.kolams.length;
      for (const k of w.map.kolams) {
        w.openKolam(g, k); const ks = top(); if (ks.constructor.name !== 'KolamScene') { r.kolamFail = k.id; break; }
        const sol = m.solve(ks.puzzle); ks.path = [sol[0]]; for (let i = 1; i < sol.length; i++) ks.step(sol[i]);
        for (let i = 0; i < 200 && top() === ks; i++) { mock.P.clear(); ks.update(DT, g); } advance();
        if (st.solved.includes(k.id) && (k.opens || []).every(({ x, y }) => w.tiles[y][x] === ',')) r.kolams++;
      }
      r.kolamsOk = r.kolams === pre; r.maxHearts = st.maxHearts;
      // side quests
      r.sq = 0;
      for (const id of ['sq1', 'sq2']) {
        const npc = w.npcs.find(n => n.id === id), it = w.sqItems.find(i => i.id === id), c0 = st.coins;
        near(npc); w.talk(g, npc); advance(); g.player.x = it.x; g.player.y = it.y; w.update(DT, g); advance(); near(npc); w.talk(g, npc); advance();
        if (st.sq[id] === 'done' && st.coins > c0) r.sq++;
      }
      // pallanguzhi champion: a bot using the level-3 AI plays (and retries after a loss, which costs nothing)
      { const npc = w.npcs.find(n => n.id === 'champion'), c0 = st.coins; r.champion = false; r.champTries = 0;
        for (let a = 0; a < 14 && !st.champions[w.map.id]; a++) {
          near(npc); w.talk(g, npc); advance(); const ps = top(); if (ps.constructor.name !== 'PallanguzhiScene') { r.champFail = 'no board'; break; } r.champTries++;
          for (let i = 0; i < 40000 && ps.mode !== 'over'; i++) { if (ps.mode === 'choose') { ps.cur = rules.chooseMove(ps.s, 3); mock.P.add('action'); } ps.update(DT, g); mock.P.clear(); if (i % 500 === 0) ps.draw(g.renderer, g); }
          const seeds = ps.out.stores[0] + ps.out.stores[1]; if (seeds !== rules.TOTAL) r.champFail = 'seed total ' + seeds;
          mock.P.add('action'); ps.update(DT, g); mock.P.clear(); advance();
        }
        r.champion = !!st.champions[w.map.id]; r.champCoins = st.coins - c0; r.champPayOk = r.champCoins === 10 + 5 * L; r.gold = !!st.goldenStick; r.playerGold = !!g.player.gold; }
      // festival items
      for (const it of [...w.items]) { g.player.x = it.x; g.player.y = it.y; w.update(DT, g); advance(); }
      r.found = st.found.length; r.bossGateOpen = !w.tiles.some(row => row.includes('B'));
      // boss: dodging bot
      const bs = w.map.arena.start; r.deaths = 0; let frames = 0, won = false;
      const enter = () => { g.player.x = (bs.x0 + 1) * TILE; g.player.y = ((bs.y0 + bs.y1) >> 1) * TILE; g.player.invuln = 1; };
      enter();
      while (frames < 60 * 600 && !won) {
        if (top() !== w) { advance(); if (top() !== w) break; }
        const bo = w.boss, pl = g.player, pc = { x: pl.x + 8, y: pl.y + 10 }, bc = { x: bo.x + 16, y: bo.y + 16 }; let ax = 0, ay = 0, atk = false;
        const away = (o, rr) => { const dx = pc.x - o.x, dy = pc.y - o.y, d = Math.hypot(dx, dy) || 1; if (d < rr) { ax = dx / d; ay = dy / d; } };
        const perp = (dir, rr) => { const rx = pc.x - bc.x, ry = pc.y - bc.y, cr = rx * dir.y - ry * dir.x; if (Math.abs(cr) < rr) { const sg = cr >= 0 ? 1 : -1; ax = -dir.y * sg; ay = dir.x * sg; } };
        if (bo.state === 'tell' && bo.pattern === 'dive') away(bo.target, 60);
        else if (bo.state === 'tell' && bo.pattern === 'charge') { const dx = bo.target.x - bc.x, dy = bo.target.y - bc.y, d = Math.hypot(dx, dy) || 1; perp({ x: dx / d, y: dy / d }, 36); }
        else if (bo.state === 'charge') perp(bo.dir, 36);
        else if (bo.state === 'tell' && bo.pattern === 'volley') { const dx = pc.x - bc.x, dy = pc.y - bc.y, d = Math.hypot(dx, dy) || 1; perp({ x: dx / d, y: dy / d }, 70); }
        else if (bo.state === 'tell' && bo.pattern === 'ring') away(bc, 85);
        else if (bo.state === 'tell' || bo.state === 'volley' || bo.state === 'ring' || bo.state === 'summon') away(bc, 75);
        else if (bo.state === 'rest' && !bo.air) { const dx = bc.x - pc.x, dy = bc.y - pc.y, d = Math.hypot(dx, dy) || 1; if (d > 24) { ax = dx / d; ay = dy / d; } pl.face = { x: dx / d, y: dy / d }; atk = d < 34; }
        else away(bc, 70);
        for (const fe of w.projectiles) { const dx = pc.x - fe.x, dy = pc.y - fe.y; if (Math.hypot(dx, dy) < 28) { const sp = Math.hypot(fe.vx, fe.vy), nx = -fe.vy / sp, ny = fe.vx / sp, sg = (dx * nx + dy * ny) >= 0 ? 1 : -1; ax = nx * sg; ay = ny * sg; } }
        // summoned imps and bats: swat or ignore; keep moving
        mock.axis = { x: ax, y: ay }; mock.P.clear(); mock.H.clear(); if (atk && frames % 12 === 0) mock.P.add('attack'); if (atk && frames % 12 < 2) mock.H.add('attack');
        const dead0 = w.respawnT > 0; w.update(DT, g); frames++;
        if (!dead0 && w.respawnT > 0) r.deaths++;
        { const tx = Math.floor((g.player.x + 8) / TILE), ty = Math.floor((g.player.y + 10) / TILE); if (w.respawnT <= 0 && !st.bossStarted && !st.bossDefeated && !(tx >= bs.x0 && tx <= bs.x1 && ty >= bs.y0 && ty <= bs.y1)) enter(); }
        if (st.bossDefeated) won = true; if (r.deaths > 12) break;
      }
      mock.axis = { x: 0, y: 0 }; mock.P.clear(); mock.H.clear(); advance();
      r.bossWon = won; r.bossSecs = Math.round(frames / 60); r.bossGateAfter = !w.tiles.some(row => row.includes('B'));
      if (!won) { out.push(r); break; }
      // festival
      const el = w.npcs.find(n => n.id === 'elder'); near(el); g.player.invuln = 0; w.talk(g, el); advance();
      r.festivalOn = top().constructor.name;
      for (let i = 0; i < 60 * 12 && top().constructor.name === 'FestivalScene'; i++) top().update(DT, g); advance();
      if (top().constructor.name === 'RestoredScene') { r.restoredCard = document.getElementById('endTitle').textContent; mock.P.add('action'); top().t = 1; top().update(DT, g); mock.P.clear(); } // the land-restored card
      r.after = { restored: st.restored, lands: st.landsRestored, drum: st.drumPieces, maxHearts: st.maxHearts, abilities: { ...st.abilities }, finale: !!st.finaleReady };
      // save/load roundtrip
      w.save(g); const raw = JSON.parse(localStorage.getItem('fiveLands.save.1')); r.saveLand = raw.state.land; r.saveRestored = raw.state.restored;
      if (L === 4) { // the finale: talk to the clay horse
        const horse = w.npcs.find(n => n.id === 'horse'); near(horse); w.talk(g, horse); advance(); const es = top(); r.ending = es.constructor.name; const phases = new Set();
        for (let i = 0; i < 60 * 90 && top() === es; i++) { es.update(DT, g); if (i % 20 === 0) { es.draw(g.renderer, g); phases.add(es.credits ? 'credits' : es.t < 8 ? 'pieces' : es.t < 28 ? 'vignettes' : 'night'); } }
        r.endingPhases = [...phases].join(','); r.endingDone = top().constructor.name; r.ended = !!g.state.ended; r.savedEnded = !!JSON.parse(localStorage.getItem('fiveLands.save.1')).state.ended;
        // continue from the save: the horse now thanks the wanderer, and champions and the golden stick came back
        const raw2 = JSON.parse(localStorage.getItem('fiveLands.save.1')); g.startWorld(1, raw2, raw2.state.look); const w2 = world(); advance();
        r.loaded = { champions: Object.keys(g.state.champions).length, gold: !!g.state.goldenStick, playerGold: !!g.player.gold, ended: !!g.state.ended };
        const h2 = w2.npcs.find(n => n.id === 'horse'); near(h2); w2.talk(g, h2); r.afterLine = top().lines[0].slice(0, 40); advance(); r.noSecondEnding = top() === w2;
      }
      out.push(r);
      if (L < 4) { const e = w.map.exit[0]; g.player.x = e.x * TILE; g.player.y = e.y * TILE; w.update(DT, g); advance(); r.nextGold = !!g.player?.gold; r.nextChamps = Object.keys(g.state.champions).length; }
    }
    g.input = real; return out;
}); let bad = 0; const fail = m => { console.log('FAIL', m); bad++; };
res.forEach((r, i) => { console.log(JSON.stringify(r));
  if (r.fail || !r.kolamsOk || r.sq !== 2 || r.found !== 3 || !r.bossWon || !r.after?.restored || !r.champion || !r.champPayOk || r.champFail || !/restored/.test(r.restoredCard || '')) fail('land ' + (i + 1) + ' incomplete'); });
if (res.length !== 5) fail('expected 5 lands, got ' + res.length);
else { const [a, b, c, d, e] = res; const abil = x => Object.entries(x.after.abilities).filter(([, v]) => v).map(([k]) => k).join(',');
  if (abil(a) !== 'spin' || abil(b) !== 'spin,dash' || abil(c) !== 'spin,dash,swim' || abil(d) !== 'spin,dash,swim,lamp') fail('ability order');
  if (!e.after.finale || e.after.drum !== 5 || e.after.lands !== 5) fail('finale flags');
  if (!e.gold || !e.playerGold) fail('golden stick not unlocked after five champions'); if (a.gold || d.gold) fail('golden stick unlocked too early');
  if (!b.nextGold === false && a.nextChamps !== 1) fail('champions not carried to the next land');
  if (e.ending !== 'EndingScene' || e.endingDone !== 'TitleScene' || !e.ended || !e.savedEnded || e.endingPhases !== 'pieces,vignettes,night,credits') fail('ending did not run to the title and save');
  if (e.loaded.champions !== 5 || !e.loaded.gold || !e.loaded.playerGold || !e.loaded.ended || !e.noSecondEnding || !/whole/.test(e.afterLine)) fail('continue after the ending'); }
if (t.errors.length) fail('page errors: ' + t.errors.join(' | '));
await t.close(); console.log(bad ? 'PLAYTHROUGH FAILED' : 'playthrough ok'); process.exit(bad ? 1 : 0);
