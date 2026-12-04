# The Five Lands — project rules
- English text only; no Tamil script or Tamil words, including in names.
- No outside libraries or game engines. Plain ES modules, no build step.
- Keep each file under about 400 lines; split when larger.
- All on-screen text comes from data/dialogue.json.
- Levels, quests, dialogue and puzzles live in data files, not code.
- After each feature, run the game in a headless browser and test it before marking it done.
- Game: 320x192 game pixels, 16x16 tiles, fixed 1/60 s update, scene stack.

## Content generators (run after editing them; commit the output)
- `node tools/make_kolams.mjs` writes lands 2-5 kolam puzzles into data/kolams.json; `node tools/check_kolams.mjs` proves every puzzle is solvable.
- `node tools/make_lands.js` writes data/lands/<id>.json for all five lands and fails if anything is unreachable, a gate leaks, or an entity is misplaced.
- Per-land text (story, elders, side quests, boss and festival lines) lives in data/dialogue.json under `land.<id>`.
- `node tools/make_sw.js` regenerates sw.js (offline cache, versioned by a hash of every game file). Run it after ANY change to index.html, src/, data/ or icons/, and commit it. `node tools/make_icons.mjs` re-renders the PNG icons from icons/icon.svg.

## Tests (run before marking a feature done; all use headless Chromium via Playwright, or plain Node)
- `npm run check` (kolam solvability + pallanguzhi rules/balance), `npm run test:playthrough` (all 5 lands, champions, ending, save/continue), `npm run test:touch`, `npm run test:offline`, `npm run test:perf` (4x CPU slowdown, mobile viewport), or `npm test` for all.
- Pallanguzhi: rules in src/pallanguzhi/rules.js (pure logic), scene in src/scenes/pallanguzhi.js, champion strength in LEVELS/LAPSE. Ending: src/scenes/ending.js (uses drawCentre from src/scenes/centres.js). Scenes that cover the whole screen set `opaque = true` so scenes beneath are not drawn.
- Art lives in code: src/systems/art.js (houses, temple, trees, people, horse, item icons; tiles.js calls it). The page around the game (title, goal, how-to-play table) is built by src/page.js from `ui.page` in data/dialogue.json, never hard-coded in index.html.

- HUD, hint, Sound button, dialogue box, kolam board and the land-restored card are web overlays in index.html driven by src/ui.js (crisp text); src/scenes/restored.js shows the restored card. `node tests/portrait.mjs` checks the phone-portrait layout.
