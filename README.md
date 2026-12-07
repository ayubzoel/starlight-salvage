# starlight-salvage

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ayubzoel/starlight-salvage/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ayubzoel/starlight-salvage/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starlight Salvage is a complete space exploration game: pilot the salvage ship Kestrel across the Veridia Reach, scan 8 sites, land the rover on 6 planets, collect salvage crystals and log every discovery. Fuel and time make every route a decision; the survey is complete when all 8 sites are charted and 120 salvage is aboard. It runs offline in a desktop browser from static files — keyboard and mouse, no network, no build step.

## Run it

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

## How to play

- **WASD / Arrow keys** — thrust (fuel burns while you thrust)
- **Click a world** — autopilot to it
- **Hold Q** near a site — scan it and log the discovery
- **E** — dock at Haven Station to refuel, land on a planet, launch back to orbit
- **A / D** on a surface — drive the rover, **W / Space** to jump, collect the glowing crystals
- **R** — restart (or call a rescue tow when out of fuel), **M** — mute

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library. Two runs write byte-identical output.

---

<sub>Entered on [make.fun](https://make.fun/?ref=v916a3tf&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
