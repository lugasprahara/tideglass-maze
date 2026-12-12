// maze.js — procedural sunken-garden generation.
// A recursive-backtracker maze (then lightly braided so wrong turns loop back
// instead of dead-ending every time), dressed with the things worth sailing for:
// a brass key in a far corner, pearls in dead ends, a sluice lever that opens
// shortcut gates through walls, and current tiles that push the boat along.
// The base maze is always solvable with the sluices shut; opening them only
// ever adds shorter routes, so the lever can never trap the player.

import { GARDENS } from './config.js';
import { makeRng, mixSeed, pick, shuffle } from './random.js';

export const DIRS = [
  { dx: 0, dy: -1, wall: 'n', opposite: 's' },
  { dx: 1, dy: 0, wall: 'e', opposite: 'w' },
  { dx: 0, dy: 1, wall: 's', opposite: 'n' },
  { dx: -1, dy: 0, wall: 'w', opposite: 'e' },
];

export function inBounds(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;
}

export function cellAt(maze, x, y) {
  return maze.cells[y * maze.cols + x];
}

function carveMaze(rng, cols, rows) {
  const cells = [];
  for (let i = 0; i < cols * rows; i++) {
    cells.push({ n: true, e: true, s: true, w: true, visited: false });
  }
  const stack = [{ x: 0, y: rows - 1 }];
  cells[(rows - 1) * cols].visited = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !cells[ny * cols + nx].visited;
    });
    if (!options.length) {
      stack.pop();
      continue;
    }
    const dir = pick(rng, options);
    const nx = cur.x + dir.dx;
    const ny = cur.y + dir.dy;
    cells[cur.y * cols + cur.x][dir.wall] = false;
    cells[ny * cols + nx][dir.opposite] = false;
    cells[ny * cols + nx].visited = true;
    stack.push({ x: nx, y: ny });
  }
  return cells;
}

/** Knock out a few extra walls so the garden has loops, not only dead ends. */
function braidMaze(rng, maze, fraction) {
  const removable = [];
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const cell = cellAt(maze, x, y);
      if (x + 1 < maze.cols && cell.e) removable.push({ x, y, dir: DIRS[1] });
      if (y + 1 < maze.rows && cell.s) removable.push({ x, y, dir: DIRS[2] });
    }
  }
  shuffle(rng, removable);
  const count = Math.floor(removable.length * fraction);
  for (let i = 0; i < count; i++) {
    const { x, y, dir } = removable[i];
    cellAt(maze, x, y)[dir.wall] = false;
    cellAt(maze, x + dir.dx, y + dir.dy)[dir.opposite] = false;
  }
}

export function degreeOf(maze, x, y) {
  const cell = cellAt(maze, x, y);
  return (cell.n ? 0 : 1) + (cell.e ? 0 : 1) + (cell.s ? 0 : 1) + (cell.w ? 0 : 1);
}

function sluiceBetween(maze, ax, ay, bx, by) {
  return maze.sluices.some(
    (s) =>
      (s.ax === ax && s.ay === ay && s.bx === bx && s.by === by) ||
      (s.ax === bx && s.ay === by && s.bx === ax && s.by === ay),
  );
}

/** Can the boat sail from one cell into an adjacent one right now? */
export function isPassable(maze, ax, ay, bx, by, sluiceOpen) {
  if (!inBounds(maze, bx, by)) return false;
  const dx = bx - ax;
  const dy = by - ay;
  const dir = DIRS.find((d) => d.dx === dx && d.dy === dy);
  if (!dir) return false;
  if (!cellAt(maze, ax, ay)[dir.wall]) return true;
  return sluiceOpen && sluiceBetween(maze, ax, ay, bx, by);
}

export function neighboursOf(maze, x, y, sluiceOpen = false) {
  const out = [];
  for (const dir of DIRS) {
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (isPassable(maze, x, y, nx, ny, sluiceOpen)) out.push({ x: nx, y: ny });
  }
  return out;
}

// Local BFS used only during placement (pathfind.js imports neighboursOf from
// here, so generation keeps its own tiny copy to avoid a cycle).
function placementDistances(maze, from) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [from.y * maze.cols + from.x];
  dist[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const cx = cur % maze.cols;
    const cy = Math.floor(cur / maze.cols);
    for (const next of neighboursOf(maze, cx, cy, false)) {
      const ni = next.y * maze.cols + next.x;
      if (dist[ni] !== -1) continue;
      dist[ni] = dist[cur] + 1;
      queue.push(ni);
    }
  }
  return dist;
}

function placeFeatures(rng, maze, garden) {
  const { cols, rows, start, gate } = maze;
  const fromStart = placementDistances(maze, start);
  const fromGate = placementDistances(maze, gate);
  const taken = new Set([`${start.x},${start.y}`, `${gate.x},${gate.y}`]);
  const claim = (cell) => {
    taken.add(`${cell.x},${cell.y}`);
    return cell;
  };
  const free = (x, y) => !taken.has(`${x},${y}`);

  // Key: a far dead end, so fetching it is a real detour off the gate route.
  let bestKey = null;
  let bestScore = -1;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!free(x, y)) continue;
      const dStart = fromStart[y * cols + x];
      const dGate = fromGate[y * cols + x];
      if (dStart < 0 || dGate < 0) continue;
      const deadEndBonus = degreeOf(maze, x, y) === 1 ? cols : 0;
      const score = dStart + dGate + deadEndBonus + rng() * 4;
      if (score > bestScore) {
        bestScore = score;
        bestKey = { x, y };
      }
    }
  }
  maze.key = claim(bestKey);

  // Lever: a junction a third of the way in, found before the sluices matter.
  const maxDist = Math.max(...fromStart);
  let lever = null;
  let leverScore = Infinity;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!free(x, y)) continue;
      const d = fromStart[y * cols + x];
      if (d < 4) continue;
      const junctionBonus = degreeOf(maze, x, y) >= 3 ? -3 : 0;
      const score = Math.abs(d - maxDist * 0.34) + junctionBonus + rng() * 2;
      if (score < leverScore) {
        leverScore = score;
        lever = { x, y };
      }
    }
  }
  maze.lever = claim(lever);

  // Pearls: dead ends first (the reward for a wrong turn), then far corners.
  const pearlSpots = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!free(x, y)) continue;
      pearlSpots.push({
        x, y,
        score: (degreeOf(maze, x, y) === 1 ? 100 : 0) + fromStart[y * cols + x] + rng() * 10,
      });
    }
  }
  pearlSpots.sort((a, b) => b.score - a.score);
  maze.pearls = [];
  for (const spot of pearlSpots) {
    if (maze.pearls.length >= garden.pearls) break;
    if (maze.pearls.some((p) => Math.abs(p.x - spot.x) + Math.abs(p.y - spot.y) < 3)) continue;
    maze.pearls.push({ x: spot.x, y: spot.y, taken: false });
    claim(spot);
  }

  // Sluices: walls whose two sides are far apart by water but adjacent through
  // the wall — opening one is a genuine shortcut, worth the lever detour.
  const sluiceCandidates = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      for (const dir of [DIRS[1], DIRS[2]]) {
        const nx = x + dir.dx;
        const ny = y + dir.dy;
        if (!inBounds(maze, nx, ny) || !cellAt(maze, x, y)[dir.wall]) continue;
        const gap = Math.abs(fromStart[y * cols + x] - fromStart[ny * cols + nx]);
        if (gap >= 9) sluiceCandidates.push({ ax: x, ay: y, bx: nx, by: ny, gap: gap + rng() * 6 });
      }
    }
  }
  sluiceCandidates.sort((a, b) => b.gap - a.gap);
  maze.sluices = [];
  for (const cand of sluiceCandidates) {
    if (maze.sluices.length >= garden.sluices) break;
    const nearExisting = maze.sluices.some(
      (s) => Math.abs(s.ax - cand.ax) + Math.abs(s.ay - cand.ay) < 4,
    );
    if (!nearExisting) maze.sluices.push({ ax: cand.ax, ay: cand.ay, bx: cand.bx, by: cand.by });
  }

  // Currents: straight-ish channels that shove the boat toward the gate side.
  maze.currents = new Map();
  const currentSpots = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!free(x, y) || fromStart[y * cols + x] < 3) continue;
      const options = neighboursOf(maze, x, y, false).filter(
        (n) => fromGate[n.y * cols + n.x] < fromGate[y * cols + x],
      );
      if (options.length) currentSpots.push({ x, y, toward: pick(rng, options) });
    }
  }
  shuffle(rng, currentSpots);
  for (const spot of currentSpots) {
    if (maze.currents.size >= garden.currents) break;
    const key = `${spot.x},${spot.y}`;
    if (maze.currents.has(key)) continue;
    maze.currents.set(key, { dx: spot.toward.x - spot.x, dy: spot.toward.y - spot.y });
  }
}

/** Build one garden deterministically from the run seed and garden index. */
export function generateMaze(seed, gardenIndex) {
  const garden = GARDENS[gardenIndex];
  const rng = makeRng(mixSeed(seed, gardenIndex * 1013904223, garden.cols, garden.rows));
  const maze = {
    cols: garden.cols,
    rows: garden.rows,
    gardenIndex,
    seed,
    cells: carveMaze(rng, garden.cols, garden.rows),
    start: { x: 0, y: garden.rows - 1 },
    gate: { x: garden.cols - 1, y: 0 },
    key: null,
    lever: null,
    pearls: [],
    sluices: [],
    currents: new Map(),
  };
  braidMaze(rng, maze, garden.braid);
  placeFeatures(rng, maze, garden);
  return maze;
}

/**
 * Wall segments in cell coordinates for drawing and collision. Sluice walls are
 * tagged so the renderer can draw planks and collision can skip them when open.
 */
export function wallSegments(maze) {
  const segments = [];
  const sluiceKeys = new Set();
  for (const s of maze.sluices) {
    if (s.bx === s.ax + 1) sluiceKeys.add(`v${s.bx},${s.ay}`);
    else if (s.ax === s.bx + 1) sluiceKeys.add(`v${s.ax},${s.ay}`);
    else if (s.by === s.ay + 1) sluiceKeys.add(`h${s.ax},${s.by}`);
    else sluiceKeys.add(`h${s.ax},${s.ay}`);
  }
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const cell = cellAt(maze, x, y);
      if (cell.w) {
        segments.push({ x1: x, y1: y, x2: x, y2: y + 1, sluice: sluiceKeys.has(`v${x},${y}`) });
      }
      if (cell.n) {
        segments.push({ x1: x, y1: y, x2: x + 1, y2: y, sluice: sluiceKeys.has(`h${x},${y}`) });
      }
      if (x === maze.cols - 1 && cell.e) {
        segments.push({ x1: x + 1, y1: y, x2: x + 1, y2: y + 1, sluice: false });
      }
      if (y === maze.rows - 1 && cell.s) {
        segments.push({ x1: x, y1: y + 1, x2: x + 1, y2: y + 1, sluice: false });
      }
    }
  }
  return segments;
}
