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
