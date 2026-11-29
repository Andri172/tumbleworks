# Tumbleworks

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Andri172/tumbleworks/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Andri172/tumbleworks/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

A physics sandbox for the desktop browser, built from static files with no
library, no build step and no network request. Its own little rigid-body
engine — gravity, stacking, friction, tumbling — drives crates, planks,
beams and balls in a builder's yard. Drop in a tower, a pyramid, a bridge,
a cart or a castle, then knock it all down: drag parts around, blast a
stack apart, or shake the ground and watch the collapse.

![A tower exploding apart mid-blast](2-collapse.jpg)

## Run it

```sh
node serve.ts
```

then open http://localhost:8080 — or just open `game/index.html` in desktop
Chrome.

## How to play

- **Tools (keys 1–5):** Drag, Crate, Plank, Ball, Blast. Pick a spawn tool
  and click the yard to drop parts; a dashed ghost shows where the part
  will land. Drag moves any part with a springy grab.
- **Build buttons:** Tower, Pyramid, Bridge, Cart and Castle drop in a
  whole construction, ready to admire or destroy.
- **Blast** detonates at the click point — light parts fly furthest.
  **Shake** rattles every part loose. **Pause** (Space) freezes the yard,
  **Clear** (C) sweeps it empty.
- Stacks settle and sleep, so a careful build stands; a careless one
  teaches you about torque.

## Layout

- `main.ts` — the hand-in program: copies the game and screenshots to the
  output folder and builds `dossier.json` with the vendored library
- `vendor/makefun-game.ts` — the make.fun game library, copied from the kit
  unchanged
- `game/` — the playable game: `index.html` plus ES modules under `src/`
  (`physics.js` is the rigid-body engine, `scenes.js` the preset
  constructions, `render.js` the canvas drawing, `main.js` the tools,
  input and screenshot scenes)
- `1-motion.jpg` … `4-castle.jpg`, at the root — four real renders of the
  game's own code, staged by the `?shot=` scenes in `game/src/main.js`
  from `shots.json`; `main.ts` copies them into the output's `screenshots/`
- `serve.ts` — a tiny static server for playing locally

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
