# Pixel Rex: Obstacle Odyssey

A 2D obstacle-course platformer in the classic run-and-jump tradition — coins, mystery
blocks, pipes, spikes, enemies to stomp, and a flagpole finish across 3 worlds.
Every sprite (hero, enemy, blocks, coins) is original pixel art drawn straight to
the `<canvas>` at runtime — there are no external image files, and no copyrighted
character designs are used.

Play it live: **https://<your-github-username>.github.io/<repo-name>/**
(replace with your published Pages URL after deploying)

## Features

- Tile-based physics platformer: running, variable-height jumping, one-way cloud
  platforms, coyote-time jumping
- Coins, rare animated gem prizes, bouncing `?` mystery blocks (pop a coin + score when bumped from below),
  brick blocks, pipes, spike hazards, patrolling enemies you can stomp
- 3 hand-built worlds with increasing difficulty, each with its own day/dusk/night
  parallax backdrop
- Score, coin count, lives, and a countdown timer, all shown in a retro HUD
- Local **leaderboard** (top 10, stored in your browser via `localStorage`) with
  name entry on a qualifying high score
- Synthesized 8-bit-style sound effects via the Web Audio API — no audio files
- Pause menu, level-complete and game-over flows, main menu

## Controls

| Action | Keys |
| --- | --- |
| Move | `←` / `→` or `A` / `D` |
| Jump | `↑`, `W`, or `Space` (hold for a higher jump) |
| Pause | `P` or `Esc` |

Touch controls appear automatically on phones and tablets.

## Running locally

This is a static, dependency-free site (plain HTML/CSS/JS) — no build step, no
npm install. Any static file server works:

```bash
# Python
python -m http.server 8000

# Node (if you have `serve` installed)
npx serve .
```

Then open `http://localhost:8000` in your browser. Opening `index.html` directly
via `file://` also works in most browsers.

## Project structure

```
index.html          Page shell, HUD, and all menu/overlay markup
css/style.css        Retro UI styling
js/constants.js      Tunable physics/gameplay constants
js/sprites.js        Pixel-art sprite data + the canvas sprite renderer
js/audio.js          WebAudio-synthesized sound effects
js/leaderboard.js     localStorage-backed leaderboard
js/levels.js         Level-building DSL + the 3 shipped worlds
js/entities.js       Player/enemy/coin/particle logic and tile collision
js/game.js           Main loop: state machine, input, camera, rendering
```

## Leaderboard scope

Scores are stored locally in each player's browser (`localStorage`), so the
leaderboard is per-device rather than global. This keeps the game fully static
and free to host on GitHub Pages with zero backend.

## Deploying to GitHub Pages

1. Push this repo to GitHub.
2. In the repo settings, go to **Pages** and set the source to the `main`
   branch, root folder.
3. Your game will be live at `https://<username>.github.io/<repo>/` within a
   minute or two.
