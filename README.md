# Tideglass Maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/lugasprahara/tideglass-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/lugasprahara/tideglass-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Chart the sunken garden, reach the golden gate.

A bright, sunlit maze game: you sail a little paper boat through teal tide-pool
channels between sandstone walls topped with hedges and coral. The golden gate
at the far corner is locked — fetch the brass key first. Your parchment chart
fills in as you sail, pearls hide in the dead ends, currents shove you along,
and a sluice lever opens shortcut gates through the walls. Three gardens of
growing size, each timed and step-counted against par, with stars for beating
par and gathering pearls. Bumping a wall splashes and costs +0.5 seconds, so
wrong turns and sloppy steering both show up on the clock.

Every garden is generated procedurally from a seed, and everything — art and
sound alike — is drawn and synthesised in code. No libraries, no images, no
audio files, no network.

## How to play

- **WASD / arrow keys** — sail · **Shift** — brisk sail (faster, wider wake)
- **Click / tap water** — chart a course and sail there automatically
- **E** or sail into the lever — toggle the sluice gates
- **P / Esc** — pause · **R** — restart garden · **M** — sound on/off
- **Enter** — start, next garden, or a fresh chart after the finale

Fetch the brass key, then sail out through the golden gate. Gather at least
60% of the pearls and beat par for the full three stars per garden.

## Run it

Play locally (Node 22+, no dependencies, no build step):

```sh
node serve.ts
```

Then open the printed address in a desktop browser. Or simply open
`game/index.html` through any static file server — the game is plain HTML and
ES modules under `game/`.

Hand in the entry (copies `game/` and `screenshots/` to the output directory
and writes `dossier.json` with the vendored make.fun library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Deterministic screenshot scenes live at `?shot=cover|start|key|win&seed=N`
(see `shots.json`); they sail real paths through the real maze, so the chart,
trail, timer and counters in the pictures are what play produces.

## Layout

- `game/index.html` — the page and canvas
- `game/src/config.js` — gardens, tuning numbers, palette
- `game/src/random.js` — seeded PRNG and helpers
- `game/src/maze.js` — procedural garden generation and feature placement
- `game/src/pathfind.js` — BFS pathfinding and distances
- `game/src/state.js` — run state, charting, scoring, stars
- `game/src/input.js` — keyboard and mouse intentions
- `game/src/audio.js` — WebAudio-synthesised sound
- `game/src/render.js` — the garden scene: water, walls, gate, boat
- `game/src/minimap.js` — the parchment chart that fills as you sail
- `game/src/hud.js` — top bar, side panel, title/pause/finish cards
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — frame loop, movement, collision, pickups
- `main.ts` — hand-in program · `serve.ts` — local static server
- `vendor/makefun-game.ts` — vendored make.fun dossier library (unchanged)

## License

MIT — see [LICENSE](LICENSE).
