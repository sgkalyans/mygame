// Quest state lives in game.state. All text comes from data/dialogue.json (game.text.land[landId]).
export const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const T = g => g.text.land[g.map.id];
export function questList(game) {
  const st = game.state, t = T(game), list = [], n = st.found.length;
  if (st.quests.main !== 'none') list.push({ title: t.quest.title, desc: fill(t.quest.desc, { n, items: Object.values(t.items).join(', ') }), done: st.quests.main === 'done' });
  for (const id of ['sq1', 'sq2']) if (st.sq[id]) list.push({ title: t.npcs[id].title, desc: t.npcs[id].desc + (st.sqGot[id] && st.sq[id] === 'active' ? ' (Found it! Return to ' + t.npcs[id].name + '.)' : ''), done: st.sq[id] === 'done' });
  return list;
}
export function elderLines(game) {
  const st = game.state, d = T(game).npcs.elder, n = st.found.length;
  if (st.quests.main === 'none') { st.quests.main = 'active'; return d.start; }
  if (st.restored) return d.after;
  if (st.bossDefeated) { st.quests.main = 'done'; return d.boss; }
  if (n >= 3) { st.quests.main = 'done'; return d.ready; }
  return d.active.map(l => fill(l, { n }));
}
// Small side quests: a villager asks you to find one thing in the fields.
export function sideQuestLines(game, id) {
  const st = game.state, d = T(game).npcs[id], ui = game.text.ui, s = st.sq[id];
  if (!s) { st.sq[id] = 'active'; return d.start; }
  if (s === 'active' && st.sqGot[id]) { st.sq[id] = 'done'; st.coins += d.reward; return [...d.done, fill(ui.sqCoins, { n: d.reward })]; }
  return s === 'active' ? d.active : d.after;
}
