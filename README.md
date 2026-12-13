# Lantern Cove 🏮🎣

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/u7an12138/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/u7an12138/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entered in [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200) on make.fun.

A complete, original fishing game that plays offline in a desktop browser from
its own static files — no build step, no library, no network request. Every
pixel is drawn on a canvas from code and every sound is synthesized with
WebAudio.

You have one dock, one rod and a whole day (06:00–22:00, about seven real
minutes) on a cove that turns through dawn mist, bright day, golden dusk and
lantern-lit night while the weather — sun, breeze, mist, rain — keeps changing
what bites.

## How to play

Open `game/index.html` in a desktop browser, or serve it:

```sh
node serve.ts          # then open http://localhost:8080
```

| Action | Keys / mouse |
| --- | --- |
| Start, strike, confirm | `Enter`, `Space` or click |
| Cast | **Hold** `Space`/mouse to charge power, **release** to throw — far casts reach deep, rarer fish |
| Hook | Press the instant the bobber plunges (ignore the nibble!) |
| Fight | **Hold** to reel, **release** when the fish surges; keep line tension in the green and out of the red, or the line snaps |
| Catch log | `L` — 12 species, with hints for the ones still hiding |
| Dockside shop | `B`, then `↑`/`↓` + `Enter` to buy worms, glow-bait, rods, line, a lantern, a lucky charm |
| Sell basket | `S` |
| Glow-bait on/off | `G` |
| Sound on/off | `M` |

## What's in the cove

- **12 original species** — Reed Minnow to the mythic Abyss Sturgeon — each
  with its own hours, favourite weather, depth, temper on the line, weight
  range, price and portrait. Trophy-sized and perfect-hook catches pay more.
- **A real fight**: tension, a sweet zone, telegraphed surges, fish stamina,
  line-stealing runs and a singing, creaking line.
- **A day worth counting**: catch log with best weights, a basket that fills
  the dock, a shop that turns fish into better gear, a daily goal and an
  end-of-day grade — then tomorrow, with everything you earned kept.
- **A living scene**: sun and moon arcs, a light-road on the water, clouds,
  birds, pines, a far-shore hut, rain rings, mist banks, fireflies, fish
  shadows under the surface and lanterns that glow as dusk falls.

## Entry layout (make.fun)

- `main.ts` — Node 22 program that hands the entry in: copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json`
  (`MAKEFUN_OUTPUT_DIR=out node main.ts` to try it locally).
- `vendor/makefun-game.ts` — the kit library, copied unchanged.
- `game/` — the playable game (`index.html` + `src/*.js` ES modules).
- `screenshots/` — 4 real renders of the game's own code, posed through
  `?shot=cover|wait|caught|log&seed=1` (see `shots.json`).
- `serve.ts` — a tiny static server for local play.

MIT licensed — see `LICENSE`.
