// Builds the text around the game (title, goal, how-to-play table, notes) from data/dialogue.json ui.page, so no page text lives in the HTML.
export function buildPage(ui) {
  const P = ui.page, $ = id => document.getElementById(id), el = (tag, text, parent) => { const e = document.createElement(tag); if (text != null) e.textContent = text; parent?.append(e); return e; };
  $('pTitle').textContent = P.title; $('pSub').textContent = P.sub; $('pGoal').textContent = P.goal;
  const how = $('pHow'); el('h2', P.howTitle, how); const tb = el('table', null, how), hr = el('tr', null, el('thead', null, tb)); P.cols.forEach(c => el('th', c, hr));
  const body = el('tbody', null, tb); for (const row of P.rows) { const tr = el('tr', null, body); row.forEach((c, i) => el(i ? 'td' : 'td', c, tr)); }
  const ab = $('pAbout'); el('h2', P.aboutTitle, ab); const ul = el('ul', null, ab); P.about.forEach(t => el('li', t, ul));
  document.title = P.title;
}
