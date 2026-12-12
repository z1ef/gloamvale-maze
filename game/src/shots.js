// Screenshot staging: ?shot=play|title|hard|win freezes a seeded, mid-run
// tableau of the real game so the maker can capture honest renders.
import { DESCENTS } from "./config.js";
import { solvePath } from "./maze.js";
import { chartAround } from "./world.js";

export function shotMode() {
  const q = new URLSearchParams(location.search);
  return { shot: q.get("shot"), seed: Number(q.get("seed") || 7) };
}

export function stageShot(world, shot) {
  if (shot === "title") return;
  const path = solvePath(world.maze, world.start, world.exit, new Map());
  const walkTo = (fraction) => {
    const stop = Math.max(1, Math.floor(path.length * fraction));
    for (let i = 1; i <= stop && i < path.length; i++) {
      world.player.x = path[i].x; world.player.y = path[i].y;
      world.trail.push({ x: path[i].x, y: path[i].y });
      world.steps++; chartAround(world);
    }
    world.player.px = world.player.x; world.player.py = world.player.y;
    world.player.facing = "right";
  };
  if (shot === "play") {
    walkTo(0.42);
    world.time = 38.4; world.score = 1240; world.oil = 71; world.gemsGot = 3;
    world.pulses = 2; world.pulsePath = solvePath(world.maze, world.player, world.exit, world.gates);
    world.pulseLeft = 2.2;
    for (const step of world.pulsePath) world.charted.add(step.y * world.spec.cols + step.x);
    world.message = "The compass needle trembles along the true path…";
  } else if (shot === "hard") {
    walkTo(0.55);
    world.time = 97.6; world.score = 2680; world.oil = 26; world.keys = 1; world.gemsGot = 6;
    world.message = "Oil runs low in Ironroot Deep. A flask glimmers two turns on.";
  } else if (shot === "win") {
    walkTo(0.97);
    world.player.x = world.exit.x; world.player.y = world.exit.y;
    world.player.px = world.exit.x; world.player.py = world.exit.y;
    world.finished = true; world.time = 141.2; world.score = 5940; world.oil = 34; world.gemsGot = 11; world.steps = 412;
    for (const step of path) world.charted.add(step.y * world.spec.cols + step.x);
    world.message = "The Vale Gate opens onto dawn.";
  }
}

export function shotLevel(shot) {
  if (shot === "hard") return 3;
  if (shot === "win") return DESCENTS.length - 1;
  return 2;
}
