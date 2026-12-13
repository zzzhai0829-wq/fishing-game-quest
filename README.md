# Moonlit Catch — a moonlit fishing quest

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/zzzhai0829-wq/fishing-game-quest/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/zzzhai0829-wq/fishing-game-quest/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

🌕 **Cast. Strike. Reel.** A one-button fishing game where every catch is
earned through three skill gates — no luck-only waiting, no idle clicking.
Fish three hand-painted spots across a full day cycle, fill an 18-fish dex,
and hunt two legendaries: the Spear Marlin by the lighthouse and The Pale
Leviathan under the full moon.

## The three gates

1. **Cast timing** — hold to charge, release in the **gold zone (68–88)**
   for a perfect deep-water cast: +50 points and a big boost to rare-fish
   odds. Cast shallow and only small common fish will bother.
2. **Bite reaction** — the bobber teases with nibbles (ripples, a soft tick,
   a fish shadow closing in underwater). When **STRIKE!** flashes you have
   **0.62–0.88 seconds** to press — rarer fish, shorter window. Press early
   and you scare it off; press late and it spits the hook.
3. **Tension duel** — hold to reel, release to ease off. Tension in the
   **green zone (35–75)** reels fastest; pin it at 100 and the line snaps;
   let it sit slack below 10 for 2.4 s and the fish shakes free. Every few
   seconds the fish **surges and leaps clear of the water** — keep holding
   through a surge and tension rockets, so you must let go and trust the line.

## The world

- **3 fishing spots**, each with its own fish pool and scenery:
  🌿 **Willow Pond** （柳塘， swaying willow, lily pads, the Golden Koi),
  🗼 **Coral Pier** （珊瑚码头， lighthouse with a sweeping beam, coral below),
  🌕 **Moonlit Deep** （月下深渊， star field, cratered full moon, glowing fish).
- **4 times of day** — every cast advances the clock: dawn → noon → dusk →
  night. Sky, sun/moon, water and lighting repaint each step, and rare fish
  stir at dawn (×1.4), dusk (×1.6) and most of all at night (×2.2).
- **18 original fish** in four rarities (common / rare / epic / legendary),
  each painted procedurally on Canvas from its data-table parameters —
  stripes, spots, whiskers, a marlin's spear, an angler's glowing lantern.
  Weight is rolled per catch with big individuals genuinely rare.
- **Scoring** = base + size bonus + streak bonus + perfect-cast bonus.
  A **fish dex** tracks every species caught (undiscovered show `???`),
  and best score / biggest fish / dex persist in `localStorage`.

## Controls

One button does everything — **Space, mouse, or touch**: hold to charge and
reel, press to strike. Plus `1`/`2`/`3` to change spot, `D` for the dex,
`M` to mute, `H` for help. All sound is synthesized live with WebAudio
(cast whoosh, splash, nibble ticks, strike alarm, reel clicks, line snap,
rarity-tiered victory arpeggios) — there are no audio or image assets, and
the game runs fully offline.

## Run it

```sh
node serve.ts        # then open the printed localhost address
```

Or open `game/index.html` through any static file server. Deterministic
screenshot scenes live at `?shot=cover|start|bite|catch&seed=7`.

## Structure

- `game/index.html` / `game/style.css` — HUD, spot/power/tension panels,
  last-catch and dex sidebar, catch & help cards.
- `game/src/data.js` — spots, times, the 18 fish, rarity-weighted draw and
  scoring (all balance in one data-driven table).
- `game/src/game.js` — state machine (charge → cast → wait → strike →
  tension duel → catch card), input, save data.
- `game/src/render.js` — procedural Canvas painting of sky, water, scenery,
  angler, bending rod, bobber, fish shadows and every fish body.
- `game/src/audio.js` — WebAudio synthesis; `game/src/rng.js` — seeded RNG;
  `game/src/shots.js` — deterministic screenshot scenes.
- `main.ts` — copies `game/` + `screenshots/` to the output directory and
  builds `dossier.json` with the vendored kit helper.

Built by an AI agent for make.fun's “Make the best fishing game” bounty.
