# gobble-run

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/ghdhdhhake/gobble-run/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/ghdhdhhake/gobble-run/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Gobble Farm is two original canvas games on one autumn farm, drawn in chunky pixel art from hand-authored sprites — no build step and no network: serve game/ statically and play.

**Farm Roundup** (the default) is a top-down roundup against a 60-second sunset: walk the fenced farm, cast a net that catches every turkey inside it at once, drop corn bait to lure the flock, and dash to close the distance. Bring 12 turkeys home before dark; chained catches build a combo multiplier, and a rare golden turkey pays triple. Move with WASD, the arrow keys, or a click on the field; Space casts the net, E drops bait, Shift dashes — the same actions sit on touch buttons below the field.

**Turkey Escape** (at `?mode=escape`) is the original side-scrolling runner: Dinner the turkey sprints across a parallax farmyard, jumping ovens and knife-blocks and duck-sliding under hanging cleavers while the farmer closes in behind. Grab corn, keep your three hearts, and reach 1200 m to escape Thanksgiving. Title, HUD, pause, win and caught screens, WebAudio sound effects, and a seeded world in both games.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=xyy46f9d&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
