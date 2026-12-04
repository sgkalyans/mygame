// Verifies every kolam puzzle is solvable and well-formed. Run: node tools/check_kolams.mjs
import fs from 'fs';
import { analyze, isSolvable, solve, validatePath } from '../src/kolam/checker.js';
const data = JSON.parse(fs.readFileSync(new URL('../data/kolams.json', import.meta.url)));
let bad = 0;
for (const p of Object.values(data)) {
  const errs = [];
  for (const path of p.paths) for (let i = 0; i < path.length; i++) {
    const [x, y] = path[i]; if (x < 0 || y < 0 || x >= p.cols || y >= p.rows) errs.push('point off grid ' + path[i]);
    if (i && (Math.abs(x - path[i - 1][0]) > 1 || Math.abs(y - path[i - 1][1]) > 1)) errs.push('step longer than 1 at ' + path[i]);
  }
  const a = analyze(p), s = solve(p), v = s && validatePath(p, s);
  if (!isSolvable(p) || !v?.complete) errs.push(`not solvable (connected=${a.connected}, odd=${a.odd.length})`);
  console.log(p.id, errs.length ? 'FAIL ' + errs.join('; ') : `ok  edges=${a.edges.length} odd=${a.odd.length}`);
  bad += errs.length;
}
process.exit(bad ? 1 : 0);
