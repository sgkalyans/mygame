# The Five Lands — project rules
- English text only; no Tamil script or Tamil words, including in names.
- No outside libraries or game engines. Plain ES modules, no build step.
- Keep each file under about 400 lines; split when larger.
- All on-screen text comes from data/dialogue.json.
- Levels, quests, dialogue and puzzles live in data files, not code.
- After each feature, run the game in a headless browser and test it before marking it done.
- Game: 320x192 game pixels, 16x16 tiles, fixed 1/60 s update, scene stack.
