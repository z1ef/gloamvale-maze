// World state for one descent: where everything sits, what the lantern has
// charted, and what a step costs.
import { DESCENTS, START_OIL, START_PULSES, OIL_FLASK, THORN_OIL_COST, THORN_TIME_COST, SCORE } from "./config.js";
import { growMaze, solvePath, farthestCell, deadEnds, distances } from "./maze.js";
import { makeRng, shuffled } from "./random.js";

const cellKey = (cols, x, y) => y * cols + x;

export function buildDescent(levelIndex, seed) {
  const spec = DESCENTS[levelIndex];
  const rng = makeRng(seed + levelIndex * 7919);
  const maze = growMaze(rng, spec.cols, spec.rows, spec.braid);
  const start = { x: 0, y: spec.rows - 1 };
  const exit = farthestCell(maze, start);
  const items = new Map();
  const gates = new Map();
  const taken = new Set([cellKey(spec.cols, start.x, start.y), cellKey(spec.cols, exit.x, exit.y)]);
  const free = (x, y) => !taken.has(cellKey(spec.cols, x, y));

  // Iron gates sit on the true path; their brass keys hide in dead ends off it,
  // so the shortcut is earned by exploring.
  const truePath = solvePath(maze, start, exit, gates);
  const gateSpots = [];
  for (let i = 0; i < spec.keys; i++) {
    const spot = truePath[Math.floor(truePath.length * (0.35 + 0.25 * i))];
    if (spot && free(spot.x, spot.y)) gateSpots.push(spot);
  }
  const gateKeys = new Set(gateSpots.map((s) => cellKey(spec.cols, s.x, s.y)));
  // Keys must be reachable without crossing a locked gate, or the descent
  // could seal itself shut: chart what the player can reach with gates closed.
  const reachable = new Set();
  {
    const queue = [start]; reachable.add(cellKey(spec.cols, start.x, start.y));
    while (queue.length) {
      const cur = queue.shift();
      const cell = maze.at(cur.x, cur.y);
      for (const d of [{ dx: 0, dy: -1, name: "up" }, { dx: 1, dy: 0, name: "right" }, { dx: 0, dy: 1, name: "down" }, { dx: -1, dy: 0, name: "left" }]) {
        if (cell.walls[d.name]) continue;
        const nx = cur.x + d.dx, ny = cur.y + d.dy, k = cellKey(spec.cols, nx, ny);
        if (!reachable.has(k) && !gateKeys.has(k)) { reachable.add(k); queue.push({ x: nx, y: ny }); }
      }
    }
  }
  const keyReachable = (c) => reachable.has(cellKey(spec.cols, c.x, c.y));
  const ends = shuffled(rng, deadEnds(maze).filter((c) => free(c.x, c.y)));
  for (const spot of gateSpots) {
    gates.set(cellKey(spec.cols, spot.x, spot.y), { x: spot.x, y: spot.y, open: false });
    taken.add(cellKey(spec.cols, spot.x, spot.y));
    const keyCell = ends.find((c) => free(c.x, c.y) && keyReachable(c))
      || shuffled(rng, maze.cells.filter((c) => free(c.x, c.y) && keyReachable(c)))[0];
    if (keyCell) { items.set(cellKey(spec.cols, keyCell.x, keyCell.y), { kind: "key", x: keyCell.x, y: keyCell.y }); taken.add(cellKey(spec.cols, keyCell.x, keyCell.y)); }
  }
  const scatter = (kind, count, preferEnds) => {
    const pool = shuffled(rng, maze.cells.filter((c) => free(c.x, c.y)));
    const sorted = preferEnds ? pool.sort((a, b) => ends.indexOf(b) - ends.indexOf(a)) : pool;
    for (const c of sorted.slice(0, count)) { items.set(cellKey(spec.cols, c.x, c.y), { kind, x: c.x, y: c.y }); taken.add(cellKey(spec.cols, c.x, c.y)); }
  };
  scatter("gem", spec.gems, true);
  scatter("oil", spec.oil, false);
  scatter("thorn", spec.thorns, false);

  return {
    spec, maze, start, exit, items, gates,
    player: { x: start.x, y: start.y, px: start.x, py: start.y, facing: "right" },
    charted: new Set([cellKey(spec.cols, start.x, start.y)]),
    trail: [{ x: start.x, y: start.y }],
    oil: START_OIL, keys: 0, pulses: START_PULSES,
    steps: 0, time: 0, score: 0, gemsGot: 0,
    pulseLeft: 0, pulsePath: [], message: "Find the Vale Gate before your lantern dies.",
    finished: false, failed: false,
  };
}

export function chartAround(world) {
  const { cols } = world.spec;
  const radius = world.oil > 45 ? 2 : world.oil > 18 ? 1 : 0;
  const p = world.player;
  for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
    const x = p.x + dx, y = p.y + dy;
    if (x >= 0 && y >= 0 && x < cols && y < world.spec.rows) world.charted.add(cellKey(cols, x, y));
  }
  world.charted.add(cellKey(cols, p.x, p.y));
}

export function chartPct(world) {
  return Math.round((world.charted.size / (world.spec.cols * world.spec.rows)) * 100);
}

export function tryStep(world, dir) {
  if (world.finished || world.failed) return "idle";
  const { cols } = world.spec;
  const cell = world.maze.at(world.player.x, world.player.y);
  if (cell.walls[dir.name]) { world.message = "Stone. The lantern gutters against a dead wall."; return "wall"; }
  const nx = world.player.x + dir.dx, ny = world.player.y + dir.dy;
  const gate = world.gates.get(cellKey(cols, nx, ny));
  if (gate && !gate.open) {
    if (world.keys > 0) {
      world.keys--; gate.open = true; world.score += SCORE.gate;
      world.message = "The brass key turns. The iron gate sighs open. +" + SCORE.gate;
      return "gate";
    }
    world.message = "An iron gate, locked fast. Somewhere a brass key waits.";
    return "locked";
  }
  world.player.x = nx; world.player.y = ny; world.player.facing = dir.name;
  world.steps++; world.score = Math.max(0, world.score - SCORE.stepCost);
  world.trail.push({ x: nx, y: ny });
  if (world.trail.length > 400) world.trail.shift();
  chartAround(world);
  const item = world.items.get(cellKey(cols, nx, ny));
  if (item) {
    world.items.delete(cellKey(cols, nx, ny));
    if (item.kind === "gem") { world.score += SCORE.gem; world.gemsGot++; world.message = "A gloam gem hums in your pocket. +" + SCORE.gem; }
    if (item.kind === "key") { world.keys++; world.score += SCORE.key; world.message = "A brass key, still warm. +" + SCORE.key; }
    if (item.kind === "oil") { world.oil = Math.min(100, world.oil + OIL_FLASK); world.score += SCORE.oil; world.message = "Oil flask. The flame stands taller. +" + SCORE.oil; }
    if (item.kind === "thorn") {
      world.oil = Math.max(0, world.oil - THORN_OIL_COST); world.time += THORN_TIME_COST;
      world.message = "Thorn snare! Oil spills and seconds bleed away.";
    }
    return item.kind;
  }
  if (nx === world.exit.x && ny === world.exit.y) {
    world.finished = true;
    const parBonus = Math.max(0, Math.round((world.spec.par - world.time) * SCORE.parBonusPerSecond));
    const chartBonus = chartPct(world) * SCORE.chartBonusPerPct;
    world.score += SCORE.descent + parBonus + chartBonus;
    world.message = "The Vale Gate opens onto dawn.";
    return "exit";
  }
  return "move";
}

export function firePulse(world) {
  if (world.pulses <= 0 || world.finished || world.failed) { world.message = "No pulses left. Trust the charted map."; return false; }
  world.pulses--;
  world.pulsePath = solvePath(world.maze, world.player, world.exit, world.gates);
  if (!world.pulsePath.length) {
    // A locked gate blocks the solving route: sketch to the nearest key instead.
    const keys = [...world.items.values()].filter((i) => i.kind === "key");
    if (keys.length) world.pulsePath = solvePath(world.maze, world.player, keys[0], new Map());
  }
  world.pulseLeft = 2.6;
  for (const step of world.pulsePath) world.charted.add(cellKey(world.spec.cols, step.x, step.y));
  world.message = "The compass needle trembles along the true path…";
  return true;
}

export function tickWorld(world, dt) {
  if (world.finished || world.failed) return;
  world.time += dt;
  world.oil = Math.max(0, world.oil - world.spec.drain * dt);
  if (world.pulseLeft > 0) world.pulseLeft = Math.max(0, world.pulseLeft - dt);
  if (world.oil <= 0) { world.failed = true; world.message = "The lantern dies. The gloam keeps this descent."; }
}

export function parText(world) {
  const left = Math.round(world.spec.par - world.time);
  return left >= 0 ? "Par " + world.spec.par + "s · " + left + "s of bonus left" : "Par " + world.spec.par + "s · " + (-left) + "s over";
}

export function solutionDistance(world) {
  const dist = distances(world.maze, world.player);
  return dist.get(world.exit.y * world.spec.cols + world.exit.x) ?? -1;
}
