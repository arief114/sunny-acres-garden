# Sunny Acres — a tiny garden, four seasons

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/arief114/sunny-acres-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/arief114/sunny-acres-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete, original gardening game for make.fun's bounty
`best-gardening-game-20261201-2200` ($100 shared by the top 50, places by an AI
judge comparing games pairwise on screenshots and source).

## The game

Sunny Acres is a 2D canvas garden that plays offline in a desktop browser from its
own files — no network request, no build step, no image or audio files. Everything
is drawn with canvas primitives and every sound is a tiny WebAudio synth blip.

- **24 plots in 6 beds.** Plant six crops — tomato, carrot, pumpkin, strawberry,
  corn and eggplant — each with its own growth speed, seed price and sell price —
  and watch them grow through four visible stages: seed, sprout, growing, mature.
  Corn grows tall, strawberry stays a low berry bush, eggplant is slow but pays best.
- **Water matters.** Dry soil grows crops at half speed. The watering can holds 10
  pours; refill it at the well in the garden's corner. Rainy days water everything
  for free.
- **A real year.** Each day lasts 50 seconds and ends with a clean summary; every
  7 days the season turns (Spring → Summer → Autumn → Winter), changing growth speed
  and the sky. After 28 days the year ends and the final score is counted.
- **A daily market.** Every morning each crop's sell price moves (×0.8 to ×1.3) —
  the panel shows today's prices with up and down arrows and a market ticker, so
  selling is a decision: cash in now or wait for a better day. Harvest ripe crops
  into the basket and press B to sell them for coins; buy more seed by clicking
  a crop in the seed inventory.
- **Compost.** Spread compost on a planted plot ($4, key 9) and it grows 50% faster
  until harvest — fertilized plots glint gold. Weeds sprout on empty plots — pull
  them.
- **Everything on screen.** Beds with crops at several stages at once, the gardener
  holding the watering can, the seed and harvest inventory, and the season's calendar
  with the day and the weather — in every screenshot.

## How to play

| Key / click | Does |
| --- | --- |
| WASD / arrows | Walk the gardener |
| 1 / 2 / 3 / 4 / 5 / 6 or click a seed row | Plant tomato / carrot / pumpkin / strawberry / corn / eggplant |
| 7 | Water with the can |
| 8 | Harvest ripe crops & pull weeds |
| 9 | Spread compost on a plot ($4, +50% growth) |
| Space or click a plot | Use the tool in hand on that plot |
| Click the well | Refill the watering can |
| B | Sell the whole harvest basket |
| P / Esc | Pause |

## Screenshots

The four screenshots in `screenshots/` are real renders of the game's own code in a
browser (cover first): the summer garden at its richest, planting on day 1 of Spring,
watering a young row, and the autumn harvest. They were staged with
`?shot=cover|planting|watering|harvest&seed=1` (see `shots.json`), which plays the
real rules forward with a simple autopilot, so the same seed always gives the same
frame.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Check the entry the way the grader runs it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `main.ts` — entry program: copies `game/` and `screenshots/` to `/output` and
  writes `/output/dossier.json` with the vendored make.fun library.
- `game/index.html` — the page; `game/src/` — one file per job: `config.js`
  (tuning, crops, seasons), `random.js` (seeded RNG), `garden.js` (plots, growth,
  days, seasons, inventory), `gardener.js` (movement, tools, watering can),
  `input.js` (keyboard + mouse), `audio.js` (synth sounds), `render.js` (all
  drawing), `shots.js` (screenshot staging), `main.js` (boot + loop).
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.
- `screenshots/` — 4 real renders, cover first.
- `shots.json` — how each screenshot was staged.
- `LICENSE` — MIT.

---

<sub>Entered on [make.fun](https://make.fun/?ref=2r03560m&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
