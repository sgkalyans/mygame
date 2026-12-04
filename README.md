# The Five Lands

A top-down adventure for browsers (desktop and mobile), ages 10 and up. A wanderer crosses five lands, wakes the clay horse
guardian, solves kolam puzzles, fights with a silambam stick and rebuilds the Festival Drum. Vanilla JavaScript (ES modules),
HTML Canvas and the Web Audio API. No libraries, no build step, no audio or image files: music, sound and art are drawn and
synthesised in code. Playable offline after the first load.

## Play it

```bash
npm start            # or: node tests/serve.mjs 8123
```

Open http://localhost:8123/. Any static file server works, because the game is just files. (Opening `index.html` straight from
disk will not work: browsers block ES modules on `file://`.)

## Controls

| Action | Keyboard | Touch | Gamepad |
|---|---|---|---|
| Move | Arrows / WASD | Left stick | Left stick / D-pad |
| Hit (hold and release to spin, once unlocked) | J / Space | Hit | A |
| Dash (once unlocked) | K / Shift | Dash | B |
| Talk, confirm | E / Enter | Action | X |
| Pause | Esc / P | Menu (top right) | Start |
| Sound on/off | M | Sound button | n/a |
| Kolam: undo, reset | Z, R | buttons | n/a |

The same instructions are in the game: "How to Play" on the title screen and in the pause menu (it also appears when a new game starts).

Pallanguzhi: Left/Right pick a cup, E sows it (hold E to speed up), Esc twice gives up. On touch, tap a cup.

## The game

On desktop the game sits in a framed page with the goal and a how-to-play table; on phones it fills the screen. In the world, a hint
hint pill ("E: Talk") appears at the bottom of the screen next to people and kolam stones, and a gold ! floats over anyone with something new to say.

- Five lands in order: Paddy Farmlands, Pasture Forest, Fishing Coast, Misty Hills, Sunbaked Wasteland.
- Each land: a village hub, three gated areas (kolam puzzles open the gates), three festival items, a boss arena, a festival and a reward.
- Rewards unlock the spin, dash, swim and lamp abilities; the fifth land leads to the finale.
- Optional: two side quests per land, bonus kolams (each gives a heart), and a pallanguzhi champion in every village. Win a game for coins; beat all five champions for a golden stick.
- Three save slots (browser local storage). The game saves on entering a new area and from the pause menu.

## Project layout

```
index.html, manifest.webmanifest, sw.js   page, install info, offline cache (sw.js is generated)
src/                                      game code (each file under about 400 lines)
  scenes/  entities/  systems/  kolam/  pallanguzhi/
data/dialogue.json                        ALL on-screen text
data/kolams.json                          kolam puzzles
data/lands/<id>.json                      the five maps (generated)
tools/                                    content generators
tests/                                    rules, playthrough, performance and offline tests
icons/                                    app icons
```

Design rules (also in `CLAUDE.md`): English text only; levels, quests, dialogue and puzzles live in data files, not code;
320x192 game pixels with 16x16 tiles; a fixed 1/60 s update and a scene stack.

## Changing content

Edit the generators, run them and commit the output:

```bash
node tools/make_kolams.mjs   # lands 2-5 kolam puzzles -> data/kolams.json
node tools/check_kolams.mjs  # proves every puzzle is solvable
node tools/make_lands.js     # data/lands/*.json; fails if anything is unreachable, a gate leaks, or an entity is misplaced
node tools/make_sw.js        # regenerate sw.js (new cache version). Run after ANY change to game files.
npm run generate             # all three of the generators above
```

Story, elders, side quests, boss lines, festival lines and champion text live in `data/dialogue.json` under `land.<id>`.

## Tests

The tests drive the real game in headless Chromium with Playwright (`npm install` once, or use a global Playwright).

```bash
npm run check             # kolam solvability + pallanguzhi rules and balance (no browser)
npm run test:playthrough  # all five lands, bosses, champions, golden stick, ending, save and continue
npm run test:touch        # phone-size viewport: on-screen buttons, stick, tapping
npm run test:offline      # service worker caches everything; reload with the network off
npm run test:perf         # mobile-size viewport with the CPU slowed 4x; needs 30+ fps and p95 frame work under 25 ms
npm test                  # everything
```

## Deploy to static hosting

The game is a folder of static files, so any static host works. A ready-made GitHub Pages workflow is in
`.github/workflows/pages.yml`:

1. Merge the work into `main` (the workflow runs on pushes to `main`).
2. In the repository on GitHub: Settings > Pages > Build and deployment > Source: **GitHub Actions**.
3. Push to `main` (or run the workflow from the Actions tab). The site appears at `https://<user>.github.io/<repo>/`.

For other hosts (Netlify, Cloudflare Pages, an S3 bucket, your own server) upload `index.html`, `manifest.webmanifest`, `sw.js`,
`icons/`, `src/` and `data/`. Serve over HTTPS so the service worker (offline play) and install prompt work. After changing any
file, run `node tools/make_sw.js` so players get the new version.
