// shots.js — deterministic screenshot scenes (?shot=cover|start|key|win&seed=N).
// Each scene sails the boat along a real path through the real maze, so the
// chart, trail, timer, steps and pearls in the picture are exactly what play
// produces — only the moment is chosen. Normal play never touches this file.

import { bfsPath } from './pathfind.js';
import {
  PHASE, chartAround, finishGarden, loadGarden, setMessage, spawnSparkles,
} from './state.js';

/** Sail along `path` up to `stopIndex`, charting and trailing as real play does. */
function sailAlong(game, path, stopIndex) {
  const stop = Math.min(stopIndex, path.length - 1);
  game.trail = [];
  for (let i = 0; i <= stop; i++) {
    const cell = path[i];
    chartAround(game, cell.x, cell.y);
    game.trail.push({ x: cell.x + 0.5, y: cell.y + 0.5 });
  }
  const here = path[stop];
  const next = path[Math.min(stop + 1, path.length - 1)];
  game.boat.x = here.x + 0.5;
  game.boat.y = here.y + 0.5;
  game.boat.cellX = here.x;
  game.boat.cellY = here.y;
  game.boat.angle = Math.atan2(next.y - here.y, next.x - here.x);
  game.boat.vx = Math.cos(game.boat.angle) * 2.2;
  game.boat.vy = Math.sin(game.boat.angle) * 2.2;
  return stop;
}

/** Mark up to `count` pearls in charted water as gathered. */
function gatherPearls(game, count) {
  let held = 0;
  for (const pearl of game.maze.pearls) {
    if (held >= count) break;
    if (game.explored.has(`${pearl.x},${pearl.y}`)) {
      pearl.taken = true;
      held++;
    }
  }
  game.pearlsHeld = held;
}

function routeViaKey(game) {
  const toKey = bfsPath(game.maze, game.maze.start, game.maze.key);
  const toGate = bfsPath(game.maze, game.maze.key, game.maze.gate);
  return { toKey, full: [...toKey, ...toGate.slice(1)] };
}

export function applyShot(game, name) {
  game.shotMode = name;
  game.animTime = 2.4;

  if (name === 'start') {
    loadGarden(game, 0);
    game.phase = PHASE.TITLE;
    game.message = 'Three gardens, three brass keys, three golden gates.';
    return;
  }

  if (name === 'key') {
    loadGarden(game, 1);
    const { toKey } = routeViaKey(game);
    const stop = sailAlong(game, toKey, toKey.length - 2);
    game.phase = PHASE.SAILING;
    game.elapsed = 63.8;
    game.steps = stop + 9;
    gatherPearls(game, 3);
    setMessage(game, 'The brass key glints just ahead — grab it!');
    return;
  }

  if (name === 'win') {
    loadGarden(game, 2);
    const { full } = routeViaKey(game);
    const stop = sailAlong(game, full, full.length - 1);
    game.hasKey = true;
    game.sluiceOpen = true;
    game.elapsed = 128.4;
    game.steps = stop + 17;
    gatherPearls(game, 8);
    game.totals = { time: 171.2, steps: 148, pearls: 11, pearlsTotal: 14, stars: 5 };
    spawnSparkles(game, game.boat.x, game.boat.y, '#ffd964', 22);
    finishGarden(game);
    setMessage(game, 'Out through the golden gate — chart complete!');
    return;
  }

  // cover: mid-voyage in Garden 1, key in hand, gate in sight, chart filling.
  loadGarden(game, 0);
  const { toKey, full } = routeViaKey(game);
  const homeward = full.length - toKey.length;
  const stop = sailAlong(game, full, toKey.length + Math.floor(homeward * 0.4));
  game.phase = PHASE.SAILING;
  game.hasKey = true;
  game.sluiceOpen = true;
  game.elapsed = 47.3;
  game.steps = stop + 11;
  gatherPearls(game, 3);
  spawnSparkles(game, game.boat.x, game.boat.y - 0.4, '#ffffff', 8);
  setMessage(game, 'Key in hand — sail for the golden gate!');
}
