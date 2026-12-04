// Quest state lives in game.state. Text comes from data/dialogue.json.
export const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
export function questList(game) {
  const st = game.state, q = game.text.quests, list = [];
  const n = st.found.length;
  if (st.quests.main !== 'none') list.push({ id: 'main', title: q.main.title, desc: fill(q.main.desc, { n }), done: st.quests.main === 'done' });
  return list;
}
export function elderLines(game) {
  const st = game.state, d = game.text.npcs.elder, n = st.found.length;
  if (st.quests.main === 'none') { st.quests.main = 'active'; return d.start; }
  if (st.restored) return d.after;
  if (st.bossDefeated) { st.quests.main = 'done'; return d.boss; }
  if (n >= 3) { st.quests.main = 'done'; return d.ready; }
  return d.active.map(l => fill(l, { n }));
}
