// Pallanguzhi rules checks (no browser): seeds are conserved, games always finish, stronger AI beats weaker AI.
import { newGame, applyMove, finish, chooseMove, TOTAL, legalMoves, LAPSE } from '../src/pallanguzhi/rules.js';
let bad = 0; const fail = m => { console.log('FAIL', m); bad++; };
function game(l0, l1) {
  let s = newGame(), n = 0;
  for (; n < 1000; n++) {
    const f = finish(s); if (f) { if (f.stores[0] + f.stores[1] !== TOTAL) fail('seeds not conserved at end'); return { ...f, n }; }
    const mv = chooseMove(s, s.turn ? l1 : l0); if (!legalMoves(s.board, s.turn).includes(mv)) fail('illegal move ' + mv);
    s = applyMove(s, mv).state; if (s.board.reduce((a, b) => a + b, 0) + s.stores[0] + s.stores[1] !== TOTAL) { fail('seed count changed'); return { winner: -1, n }; }
  }
  fail('game did not finish'); return { winner: -1, n };
}
let maxN = 0; const tally = (a, b, g = 300) => { const w = [0, 0, 0]; for (let i = 0; i < g; i++) { const r = game(a, b); maxN = Math.max(maxN, r.n); w[r.winner < 0 ? 2 : r.winner]++; } return w; };
const a = tally(3, 1), b = tally(2, 1), c = tally(3, 2);
console.log('level3 vs level1 (wins/losses/draws):', a.join('/'), '  level2 vs level1:', b.join('/'), '  level3 vs level2:', c.join('/'), '  longest game', maxN, 'moves');
if (a[0] < a[1] * 1.5) fail('level 3 should clearly beat level 1'); if (b[0] <= b[1]) fail('level 2 should beat level 1');
// Champion balance: a greedy (level 2) player must be able to beat every champion more often than not, and the last one must still be hard.
const greedyVsChamp = (lv, lapse, g = 400) => { let w = 0; for (let i = 0; i < g; i++) { let s = newGame(); while (!finish(s)) s = applyMove(s, chooseMove(s, s.turn ? lv : 2, Math.random, s.turn ? lapse : 0)).state; if (finish(s).winner === 0) w++; } return w / g; };
const rates = [1, 2, 2, 3, 3].map((lv, i) => greedyVsChamp(lv, LAPSE[i])); console.log('greedy player win rate per champion:', rates.map(x => (x * 100).toFixed(0) + '%').join(' '));
rates.forEach((x, i) => { if (x < 0.5) fail('champion ' + (i + 1) + ' too hard for a greedy player'); }); if (rates[4] > 0.97) fail('last champion too easy');
// A casual player (random cups) must still win a fair share, or the game feels rigged: at least 45% against the first champion and 15% against the last.
const randVsChamp = (lv, lapse, g = 1500) => { let w = 0; for (let i = 0; i < g; i++) { let s = newGame(); while (!finish(s)) { const m = legalMoves(s.board, s.turn); s = applyMove(s, s.turn ? chooseMove(s, lv, Math.random, lapse) : m[Math.floor(Math.random() * m.length)]).state; } if (finish(s).winner === 0) w++; } return w / g; };
const casual = [1, 2, 2, 3, 3].map((lv, i) => randVsChamp(lv, LAPSE[i])); console.log('casual (random) player win rate per champion:', casual.map(x => (x * 100).toFixed(0) + '%').join(' '));
if (casual[0] < 0.45) fail('first champion too hard for a casual player'); if (casual[4] < 0.15) fail('last champion too hard for a casual player'); casual.forEach((x, i) => { if (x < 0.15) fail('champion ' + (i + 1) + ' too hard for a casual player'); });
console.log(bad ? 'FAILED' : 'rules ok'); process.exit(bad ? 1 : 0);
