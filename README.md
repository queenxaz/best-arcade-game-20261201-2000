# NOVA SALVAGE

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/queenxaz/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/queenxaz/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the make.fun **best-arcade-game-20261201-2000** bounty.
Pilot the salvage skiff *Kestrel-9* through the Shattered Belt: crack asteroids with
your harvest cannon, grab the star-shards they drop, and dodge the red void-mines.

## How to play

| Input | Action |
|---|---|
| WASD / Arrow keys | Thrust the skiff |
| Mouse | Aim the harvest cannon |
| Click / Space | Fire |
| Shift / Right-click | Dash (brief invulnerability, 2.5s recharge) |
| P / Esc | Pause |
| M | Mute |
| Enter / R | Start / restart |

## The rules, in ten seconds

- **Shoot rocks** — large asteroids split into mediums, mediums into smalls. Every
  kill drops star-shards.
- **Grab shards** — each one scores `25 × combo`. Pickups chain a combo multiplier
  up to **x8**; taking a hit resets it.
- **Near misses pay** — skim an asteroid without touching it for **+25**.
- **Mines** — red spiked mines fuse when you get close. Shoot them from far away
  to defuse them for **+150**; let one blow up next to you and it costs a hull.
- **Power-ups** — Shield (absorbs one hit), Magnet (pulls shards in), Overdrive
  (double fire rate, double score).
- **Waves** — every wave adds more rocks and more mines. Every 5th wave a giant
  **core asteroid** appears; crack it and it rains shards. Clear a wave for a
  `250 × wave` bonus.
- **Hull** — you have 3 hull hearts. Lose them all and the run ends; the game-over
  screen shows your final score, wave reached, best combo, shards harvested and
  shot accuracy.

## Running it

No build step, no network. Serve `game/` with any static server and open
`index.html` in a desktop browser:

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

All art is drawn on canvas and all sound is synthesized live with WebAudio —
there are no external assets.

## Layout

- `game/index.html` — the page, a single canvas
- `game/src/main.js` — boot, frame loop, title / playing / paused / game-over states
- `game/src/world.js` — entities, physics, collisions, scoring
- `game/src/waves.js` — wave director: spawn plans and difficulty scaling
- `game/src/render.js` — canvas drawing: nebula, starfield, entities, HUD, screens
- `game/src/audio.js` — WebAudio synth: sound effects and the music loop
- `game/src/input.js` — keyboard + mouse
- `game/src/scenes.js` — photogenic pre-seeded states for the screenshots
  (`?scene=title|action|frenzy|gameover`)
- `main.ts` — the make.fun hand-in program (Node 22): copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real renders of the game's own code

## License

MIT — see `LICENSE`.
