# neon-canyon-runner

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Rikka-02/neon-canyon-runner/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Rikka-02/neon-canyon-runner/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

Neon Canyon Runner is a sunset chase-view flight game that runs in a desktop browser from static files, with no network requests and no external assets. Thread glowing target rings to build a combo, dodge rock pillars and security drones, manage fuel and hull, and land on runway 27 when the mission calls for it — altitude, speed and heading stay on the HUD and a lit instrument panel throughout.

## Run it

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080 in a desktop browser
```

---

<sub>Entered on [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>

## Controls

- **Mouse** — steer toward the pointer; **hold click** to boost
- **Arrow keys / A, D** — bank and climb
- **W / S** — throttle up / down
- **Space / Shift** — boost
- **P** — pause · **M** — mute · **R** — restart

## Layout

- `game/index.html` — page shell; loads `game/src/main.js`
- `game/src/config.js` — tuning constants and sector themes
- `game/src/world.js` — canyon contents and chase-camera projection
- `game/src/aircraft.js` — the jet, drawn from behind
- `game/src/hud.js` — altitude/speed/heading readouts and instrument panel
- `game/src/render.js` — sky, canyon, entities, particles, cards
- `game/src/input.js` — keyboard and mouse as pilot intent
- `game/src/audio.js` — WebAudio-synthesised engine and cues
- `game/src/random.js` — seeded randomness for deterministic scenes
- `game/src/main.js` — flight model, missions, collisions, game loop
- `main.ts` — copies `game/` and `screenshots/` to the output directory
  and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — renders of the game itself (`?shot=1` … `?shot=4`
  freeze the exact scenes that were captured)

## License

MIT — see [LICENSE](LICENSE).
