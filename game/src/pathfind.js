// pathfind.js — breadth-first search over the maze graph.
// Used for click-to-sail, for placing the key/pearls/lever where they are worth
// the detour, and by the headless solvability test. Pure functions, no state.

import { neighboursOf } from './maze.js';

export function cellIndex(maze, x, y) {
  return y * maze.cols + x;
}

/**
 * Shortest path from `from` to `to` as a list of {x, y} cells including both ends,
 * or null when unreachable. Options: { sluiceOpen, allowGate } — the golden gate
 * cell counts as blocked until the key is held, so pathfinding respects that too.
 */
export function bfsPath(maze, from, to, options = {}) {
  const { sluiceOpen = false, allowGate = true } = options;
  if (from.x === to.x && from.y === to.y) return [{ x: from.x, y: from.y }];
  const prev = new Int32Array(maze.cols * maze.rows).fill(-2);
  const queue = [cellIndex(maze, from.x, from.y)];
  prev[queue[0]] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const cx = cur % maze.cols;
    const cy = Math.floor(cur / maze.cols);
    for (const next of neighboursOf(maze, cx, cy, sluiceOpen)) {
      if (!allowGate && next.x === maze.gate.x && next.y === maze.gate.y) continue;
      const ni = cellIndex(maze, next.x, next.y);
      if (prev[ni] !== -2) continue;
      prev[ni] = cur;
      if (next.x === to.x && next.y === to.y) {
        const path = [];
        for (let at = ni; at !== -1; at = prev[at]) {
          path.push({ x: at % maze.cols, y: Math.floor(at / maze.cols) });
        }
        return path.reverse();
      }
      queue.push(ni);
    }
  }
  return null;
}

/** Distance (in cells) from `from` to every reachable cell; -1 where unreachable. */
export function bfsDistances(maze, from, options = {}) {
  const { sluiceOpen = false } = options;
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [cellIndex(maze, from.x, from.y)];
  dist[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const cx = cur % maze.cols;
    const cy = Math.floor(cur / maze.cols);
    for (const next of neighboursOf(maze, cx, cy, sluiceOpen)) {
      const ni = cellIndex(maze, next.x, next.y);
      if (dist[ni] !== -1) continue;
      dist[ni] = dist[cur] + 1;
      queue.push(ni);
    }
  }
  return dist;
}

export function distanceAt(maze, dist, x, y) {
  return dist[cellIndex(maze, x, y)];
}
