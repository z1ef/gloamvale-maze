# gloamvale-maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/z1ef/gloamvale-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/z1ef/gloamvale-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Gloamvale is a lantern-lit maze game in five descents. Each descent grows a fresh procedural labyrinth — wider, darker and hungrier than the last — and your lantern burns down as you walk. Chart the survey map as you explore, spend brass keys on iron gates that block the true path, gamble dead ends for gloam gems, dodge thorn snares that spill oil and seconds, and spend compass pulses to sketch the way out when the dark closes in. Every run is timed, stepped and scored against par.

Play with WASD or the arrow keys, Space for a compass pulse, R to restart a descent — or use the on-screen pad with the mouse. The game is plain static files under `game/` with no build step and no network: any static server serves it, and it plays offline in desktop Chrome. `main.ts` hands the entry in, copying `game/` and `screenshots/` to `/output` and writing `dossier.json` with the vendored make.fun library.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
python3 -m http.server 8080 --directory game
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=3p1xdg1h&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
