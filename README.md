[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg?ref=nct8f6hz)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/li123shengsheng-cyber/best-arcade-game-20261201-2000/rank.svg?ref=nct8f6hz)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/li123shengsheng-cyber/best-arcade-game-20261201-2000/reward.svg?ref=nct8f6hz)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# LUMENFALL — Catch the Stars

A neon arcade game built from scratch for the make.fun **best arcade game** bounty. You fly a little star sloop along the bottom of a night sky, scooping up falling star shards and golden comets while weaving between spiked void mines. The rule fits in one sentence; mastering it takes a hundred runs.

## How it plays

- **Move** with ← → / A D, the mouse, or touch drag. **Dash** with Space or click. The sloop steers on real velocity — it leans into turns and leaves dash afterimages behind.
- **Catch shards** (+10 × combo). Every catch in a row raises the combo multiplier, up to **x8** — a missed shard resets it, so chasing a far star is a genuine gamble.
- **Combo x8 ignites FEVER**: 8 seconds of double points, a gold-tinted sky, and a sparkle over the music.
- **Golden comets** fall fast but pay +50 × combo.
- **Void mines** cost a life and wipe your combo. **Dash through a mine** to smash it for bonus points — and **graze** one (brush past without touching) for a CLOSE! bonus. That risk-reward triangle is the heart of the game.
- **Hearts** (+1 life, max 5) and **shields** (absorb one hit) fall rarely.
- Every wave demands more catches and the sky falls faster; every 4th wave opens with a **meteor storm**. Clearing a wave pays a bonus.
- 3 lives, instant restart (R or click), pause (P), mute (M). Best score is saved locally.

## Screenshots

| Shot | What it shows |
| --- | --- |
| `1-title.jpg` | Title screen with the falling-star sky |
| `2-gameplay.jpg` | Mid-game: score top-centre, lives top-left, wave top-right, combo meter |
| `3-action.jpg` | Wave-4 meteor storm with a dash in progress |
| `4-gameover.jpg` | Game over with the final score and run stats |

## Tech

- Plain static files under `game/` — no build step, no network, no libraries. Opens in desktop Chrome from any static server.
- Canvas 2D art drawn in code (no image assets), synthesized WebAudio sound effects plus a bass-line music loop (no audio files), seeded RNG (`?seed=N` replays the same sky), deterministic screenshot scenes (`?shot=title|play|action|over`).
- Source split by job: `tuning.js` (balance), `rng.js` (seeded RNG), `sfx.js` (synth), `controls.js` (keyboard/mouse/touch), `engine.js` (rules, spawning, scoring, FEVER), `paint.js` (drawing + HUD + screens), `scenes.js` (screenshot staging), `boot.js` (loop + screens).

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts` library.

## License

MIT — see [LICENSE](LICENSE).
