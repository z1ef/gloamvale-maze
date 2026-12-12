// Maze growing: a carved depth-first labyrinth, lightly braided so wrong turns
// loop back instead of always dead-ending, with the true path solved by BFS.
import { randInt, shuffled } from "./random.js";

export const DIRS = [
  { dx: 0, dy: -1, name: "up" },
  { dx: 1, dy: 0, name: "right" },
  { dx: 0, dy: 1, name: "down" },
  { dx: -1, dy: 0, name: "left" },
];
export const DIR_BY_NAME = { up: DIRS[0], right: DIRS[1], down: DIRS[2], left: DIRS[3] };
const OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };

export function growMaze(rng, cols, rows, braid) {
  const cells = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    cells.push({ x, y, walls: { up: true, right: true, down: true, left: true }, seen: false });
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows) ? null : cells[y * cols + x];
  const stack = [at(0, 0)];
  at(0, 0).seen = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = shuffled(rng, DIRS).filter((d) => { const n = at(cur.x + d.dx, cur.y + d.dy); return n && !n.seen; });
    if (!options.length) { stack.pop(); continue; }
    const d = options[0];
    const next = at(cur.x + d.dx, cur.y + d.dy);
    cur.walls[d.name] = false;
    next.walls[OPPOSITE[d.name]] = false;
    next.seen = true;
    stack.push(next);
  }
  // Braid: knock through a few extra walls so the vale has loops to gamble on.
  const loops = Math.floor(cols * rows * braid);
  for (let i = 0; i < loops; i++) {
    const cell = cells[randInt(rng, 0, cells.length - 1)];
    const d = DIRS[randInt(rng, 0, 3)];
    const n = at(cell.x + d.dx, cell.y + d.dy);
    if (n) { cell.walls[d.name] = false; n.walls[OPPOSITE[d.name]] = false; }
  }
  return { cols, rows, cells, at };
}

export function solvePath(maze, from, to, gates) {
  const key = (x, y) => y * maze.cols + x;
  const prev = new Map([[key(from.x, from.y), null]]);
  const queue = [{ x: from.x, y: from.y }];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) break;
    const cell = maze.at(cur.x, cur.y);
    for (const d of DIRS) {
      if (cell.walls[d.name]) continue;
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      const gate = gates.get(key(nx, ny));
      if (gate && !gate.open) continue;
      if (!prev.has(key(nx, ny))) { prev.set(key(nx, ny), cur); queue.push({ x: nx, y: ny }); }
    }
  }
  if (!prev.has(key(to.x, to.y))) return [];
  const path = [];
  let cur = { x: to.x, y: to.y };
  while (cur) { path.push(cur); cur = prev.get(key(cur.x, cur.y)); }
  return path.reverse();
}

export function distances(maze, from) {
  const dist = new Map([[from.y * maze.cols + from.x, 0]]);
  const queue = [{ x: from.x, y: from.y }];
  while (queue.length) {
    const cur = queue.shift();
    const cell = maze.at(cur.x, cur.y);
    for (const d of DIRS) {
      if (cell.walls[d.name]) continue;
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      const k = ny * maze.cols + nx;
      if (!dist.has(k)) { dist.set(k, dist.get(cur.y * maze.cols + cur.x) + 1); queue.push({ x: nx, y: ny }); }
    }
  }
  return dist;
}

export function farthestCell(maze, from) {
  const dist = distances(maze, from);
  let best = from, bestD = -1;
  for (const [k, d] of dist) if (d > bestD) { bestD = d; best = { x: k % maze.cols, y: Math.floor(k / maze.cols) }; }
  return best;
}

export function deadEnds(maze) {
  return maze.cells.filter((c) => DIRS.filter((d) => !c.walls[d.name]).length === 1);
}
