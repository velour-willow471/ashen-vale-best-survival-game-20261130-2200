# ashen-vale-best-survival-game-20261130-2200

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/velour-willow471/ashen-vale-best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/velour-willow471/ashen-vale-best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Ashen Vale — Rowan the wanderer wakes in a pine vale with an empty satchel and a long night ahead. A complete survival game in vanilla JavaScript + canvas: a day/night cycle with dawn, dusk and a wolf-haunted night, health / hunger / warmth needs, gathering (chop pines, crack boulders, pick berries, pull fibre), crafting (campfire, shelter, torch), grey wolves that stalk at dusk and hunt at night, rain, and a campfire's light that holds them back. Survive the night, rest by your shelter, and see day two.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

No build step, no network requests: `game/` is plain static files.

## How to play

| Key / mouse | What it does |
| --- | --- |
| WASD / arrows | Move Rowan |
| Click | Chop a pine, crack a boulder, pick berries, pull fibre, feed a campfire — or swing the axe at a wolf |
| Space | Swing the axe at the nearest wolf |
| E | Eat a berry (+hunger, +a little health) |
| 1 | Build a campfire (5 wood + 3 stone) — light and warmth, wolves keep away |
| 2 | Build a shelter (8 wood + 4 fibre) — rest beside it to mend health |
| 3 | Light a torch (2 wood + 1 fibre) — carry light into the night |
| P / Esc | Pause |
| M | Mute |
| R | Try again after the vale keeps you |

## Files

- `game/index.html` — page shell, canvas, overlays
- `game/style.css` — the page shell's look
- `game/src/config.js` — tuning numbers and tiny math helpers
- `game/src/random.js` — seeded random numbers (one seed, one vale)
- `game/src/world.js` — terrain, nodes, structures, the sky clock and weather
- `game/src/player.js` — Rowan: movement, hunger, warmth, eating, the axe
- `game/src/wolves.js` — the grey wolves: stalking, chasing, biting, fleeing fire
- `game/src/crafting.js` — gathering and crafting: chop, mine, pick, build
- `game/src/render.js` — everything the eye sees: the vale, the night light, the HUD
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — sounds, all synthesised in WebAudio
- `game/src/shots.js` — the screenshot scenes behind `?shot=`
- `game/src/main.js` — the loop: boot, screens, input wiring, the day's turning
- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
