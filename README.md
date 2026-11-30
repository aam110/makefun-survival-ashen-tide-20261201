# ASHEN TIDE — 7 hari, 12 resep, 3 bioma

[![bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/aam110/makefun-survival-ashen-tide-20261201/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/aam110/makefun-survival-ashen-tide-20261201/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

**ASHEN TIDE** — survive 7 days on Blacksand Isle, a volcanic black-sand island. Day: chop emberwood, crack stone, pick bloodberries, build a shelter. Night: ash-wolves hunt by scent — only the campfire and your torch hold the line. Day 6 brings the ash-storm. Live to the last dawn.

## What the screenshots show

1. **Day chop (cover)** — Kara mid-chop at Old Ember, full side HUD (health/hunger/warmth, day clock, inventory, tools), campfire + snare line built, Ashfang stalking the treeline.
2. **Wolf night** — campfire light pool, three named wolves circling with alert meters, torch lit, hunger dropping.
3. **Crafting** — the 12-recipe crafting panel open, shelter 60% built, a snare that caught a hare.
4. **Dusk ash-storm, day 7** — two threats at once (wolves + storm) and the 7-day expedition results strip with medals.

## How to play

Open `game/index.html` in desktop Chrome. No network, no build step.

- **WASD / arrows** — move (click the world to walk there too)
- **E** — gather / chop (near a tree, rock, or bush); stand by a dead fire with wood to relight it
- **Q** — crafting panel, then **1–5** to craft (shelter, spear, snare, torch, bandage)
- **F** — eat berries or cooked fish
- **T** — torch on/off (wolves fear the flame)
- **R** — play again after winning or losing

## The systems

- **Day–night rhythm** — one game day is 4 real minutes; night is colder and the wolves close in.
- **Hunger / warmth / health** — hunger drains always, warmth drains at night; both at zero eat your health.
- **Wolf AI** — three named wolves (Ashfang, Cinder, Smoketail) with a visible alert meter: they stalk by day, circle the fire by night, hunt you when the fire dies, and flee a raised torch.
- **Crafting that answers danger** — shelter blocks the cold, snares catch food (and wolves), torches ward the pack, bandages heal.
- **Campaign** — 7 named expeditions (Landfall → The Last Dawn) with a results strip and medals.

## Files

- `main.ts` — hand-in program (Node stdlib only): copies `game/` + `screenshots/` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `game/` — the playable game: `index.html`, `style.css`, `src/rng.js` (seeded RNG), `src/world.js` (the island), `src/render.js` (all drawing + HUD), `src/game.js` (state, wolves, crafting), `src/main.js` (boot + input).
- `screenshots/` — 4 real renders of the game's own code (`?shot=0..3`).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
