# PULSAR

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/sunxi123987/makefun-arcade-game-v2/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/sunxi123987/makefun-arcade-game-v2/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**PULSAR** — one button, one ring, everything burns. An original arcade game built for the [make.fun best arcade game bounty](https://make.fun/c/best-arcade-game-20261201-2000).

You are a pulsar star in a crowded void. Hostile shapes drift in from the edges in escalating waves — you have no gun. Your only weapon is the pulse: hold SPACE or CLICK to charge a ring of light, release to burn everything the ring touches. Kills up close pay triple (POINT BLANK), chained kills raise a combo multiplier up to x8, and the longer you let them come close before you burn them, the richer you get.

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts
# then open http://localhost:8080
```

No network requests, no build step — every file the game loads lives under `game/`.

| Control | Action |
| --- | --- |
| WASD / arrows | Move |
| Hold SPACE / mouse | Charge the pulse (slower while charging) |
| Release SPACE / mouse | Fire the ring — bigger when fully charged |
| P | Pause |
| M | Mute |
| Enter / R | Start / restart (instant) |

Score sits at the top, lives (hearts) in the top-left corner, the wave number and hostiles left in the top-right, and game over shows the final score, the wave reached, and what felled you.

## The enemies

- **Mote** (pink triangle) — small, fast, comes straight at you.
- **Darter** (orange dart) — fast zigzag hunter.
- **Splitter** (green hexagon) — splits into three motes when it burns.
- **Brute** (red octagon) — slow, armoured, worth 450.
- **Spitter** (purple diamond) — holds its distance and fires slow orbs at you.

Pickups drop from kills: **Tempo** (faster pulses), **Echo** (a second delayed ring), **Aegis** (blocks one hit), **Heart** (+1 life).

## Layout

- `game/` — the playable game (static files): `index.html` plus `src/` modules (`config`, `random`, `audio`, `input`, `waves`, `world`, `render`, `autopilot`, `shots`, `main`).
- `screenshots/` — 4 real renders of the game in a browser (title, wave 2, wave 5, game over).
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored `vendor/makefun-game.ts`.
- `serve.ts` — a tiny static server for local play-testing.
- `shots.json` — the four screenshot scenes (`?shot=start|play|late|end&seed=20261202`).

Verify the hand-in locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Two runs write byte-identical output.

## License

MIT — see [LICENSE](LICENSE).
