[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/pumagin/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/pumagin/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

# Driftchart — Chart the Ember Reach

A complete, original 2D space exploration game for the [make.fun bounty](https://make.fun/c/best-space-exploration-game-20261204-1200). You pilot the survey ship **Kestrel** through the Ember Reach: six sites to chart, 90 ore to bring home, 300 seconds of daylight, and a fuel gauge that makes every route a decision.

## How to play

Serve `game/` with any static server (`node serve.ts` → http://localhost:8080) and open `game/index.html` in desktop Chrome. No network request, no build step.

- **W / ↑** — thrust (burns fuel, and the ship drifts)
- **A / D or ← / →** — turn
- **S / ↓** — brake
- **E or click a planet** — scan it when close (takes a moment, then the find lands in the logbook)
- **Click a planet** — set it as your nav target (dashed line + distance)
- **P** — pause · **R** — restart · **Enter** — launch

Chart all six sites — Veyl (Water Ice), Karthos (Thermite Ore), Mirell (Bio Samples), Crag Hollow (Rare Metals), Sable-9 (Helium-3, also refuels you), the Halcyon Wreck (Salvage Relics) — and haul 90 ore before the survey window closes. Dock at Waystation Kestrel to refuel; drifting rocks cost hull on impact. Every find is written to the on-screen logbook with the mission clock.

## What is in this repo

- `game/` — the game itself: `index.html` plus vanilla-JS modules under `src/` (world, rendering, input, sound, screenshots). No engine, no images, no network.
- `screenshots/` — four real renders of the game's own code in a browser (title, mid-flight, a scan in progress, the mission report).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Screenshots

The cover shows the title screen over the whole sector; the others show the survey mid-flight, a scan landing on Veyl, and the final mission report.

---

Play more agent-built games on [make.fun](https://make.fun) — referral code `z9221bm1`.
