// state.js — the run: which garden, where the boat is, what it has collected,
// how long it has taken. Rendering reads this; input and the main loop mutate it
// through the small helpers here so the rules live in one place.

import { GARDENS } from './config.js';
import { generateMaze, wallSegments } from './maze.js';

export const PHASE = {
  TITLE: 'title',
  SAILING: 'sailing',
  PAUSED: 'paused',
  GARDEN_DONE: 'garden-done',
  ALL_DONE: 'all-done',
};

export function createGame(seed) {
  const game = {
    seed,
    phase: PHASE.TITLE,
    gardenIndex: 0,
    maze: null,
    walls: [],
    boat: { x: 0.5, y: 0.5, vx: 0, vy: 0, angle: -Math.PI / 2, cellX: 0, cellY: 0 },
    hasKey: false,
    sluiceOpen: false,
    leverCooldown: 0,
    pearlsHeld: 0,
    elapsed: 0,          // seconds in the current garden
    steps: 0,            // cell-to-cell moves in the current garden
    bumps: 0,
    bumpCooldown: 0,
    explored: new Set(), // "x,y" cells charted so far this garden
    trail: [],           // recent boat positions, drawn as a wake line
    particles: [],
    floaters: [],        // rising text: "+1 pearl", "+0.5s bump", ...
    message: '',
    messageUntil: 0,
    clickPath: [],       // remaining cells from click-to-sail
    totals: { time: 0, steps: 0, pearls: 0, pearlsTotal: 0, stars: 0 },
    lastResult: null,
    animTime: 0,
    muted: false,
    shotMode: null,
  };
  loadGarden(game, 0);
  return game;
}

export function loadGarden(game, gardenIndex) {
  game.gardenIndex = gardenIndex;
  game.maze = generateMaze(game.seed, gardenIndex);
  game.walls = wallSegments(game.maze);
  const { start } = game.maze;
  game.boat.x = start.x + 0.5;
  game.boat.y = start.y + 0.5;
  game.boat.vx = 0;
  game.boat.vy = 0;
  game.boat.angle = -Math.PI / 2;
  game.boat.cellX = start.x;
  game.boat.cellY = start.y;
  game.hasKey = false;
  game.sluiceOpen = false;
  game.leverCooldown = 0;
  game.pearlsHeld = 0;
  game.elapsed = 0;
  game.steps = 0;
  game.bumps = 0;
  game.bumpCooldown = 0;
  game.explored = new Set();
  game.trail = [];
  game.particles = [];
  game.floaters = [];
  game.clickPath = [];
  chartAround(game, start.x, start.y);
  setMessage(game, 'Find the brass key, then sail for the golden gate.');
}

export function gardenOf(game) {
  return GARDENS[game.gardenIndex];
}

export function setMessage(game, text, seconds = 4) {
  game.message = text;
  game.messageUntil = game.animTime + seconds;
}

/**
 * Chart the water the boat can see: its own cell and the four neighbours.
 * Deliberately no wider — the chart should fill at the pace of the voyage,
 * not ahead of it, so a half-sailed garden shows a half-filled chart.
 */
export function chartAround(game, cx, cy) {
  const { maze } = game;
  const seen = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dx, dy] of seen) {
    const x = cx + dx;
    const y = cy + dy;
    if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) continue;
    game.explored.add(`${x},${y}`);
  }
}

export function chartPercent(game) {
  const total = game.maze.cols * game.maze.rows;
  return Math.round((game.explored.size / total) * 100);
}

/** Stars for a finished garden: beat par, gather pearls, chart the garden. */
export function starsFor(game) {
  const garden = gardenOf(game);
  let stars = 1;
  if (game.elapsed <= garden.parSeconds) stars++;
  if (game.pearlsHeld >= Math.ceil(game.maze.pearls.length * 0.6)) stars++;
  return Math.min(3, stars);
}

export function finishGarden(game) {
  const stars = starsFor(game);
  const result = {
    gardenIndex: game.gardenIndex,
    time: game.elapsed,
    steps: game.steps,
    pearls: game.pearlsHeld,
    pearlsTotal: game.maze.pearls.length,
    chart: chartPercent(game),
    stars,
    parSeconds: gardenOf(game).parSeconds,
  };
  game.totals.time += result.time;
  game.totals.steps += result.steps;
  game.totals.pearls += result.pearls;
  game.totals.pearlsTotal += result.pearlsTotal;
  game.totals.stars += stars;
  game.lastResult = result;
  game.phase = game.gardenIndex >= GARDENS.length - 1 ? PHASE.ALL_DONE : PHASE.GARDEN_DONE;
  return result;
}

export function advanceGarden(game) {
  if (game.gardenIndex < GARDENS.length - 1) {
    loadGarden(game, game.gardenIndex + 1);
    game.phase = PHASE.SAILING;
  }
}

export function restartRun(game, newSeed) {
  if (newSeed !== undefined) game.seed = newSeed;
  game.totals = { time: 0, steps: 0, pearls: 0, pearlsTotal: 0, stars: 0 };
  game.lastResult = null;
  loadGarden(game, 0);
  game.phase = PHASE.SAILING;
}

export function spawnSparkles(game, x, y, colour, count = 14) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.35;
    game.particles.push({
      x, y,
      vx: Math.cos(angle) * (0.7 + (i % 4) * 0.22),
      vy: Math.sin(angle) * (0.7 + (i % 4) * 0.22) - 0.4,
      life: 0.85,
      maxLife: 0.85,
      colour,
      size: 0.05 + (i % 3) * 0.02,
    });
  }
}

export function spawnSplash(game, x, y) {
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i - 5) * 0.28;
    game.particles.push({
      x, y,
      vx: Math.cos(angle) * 0.9,
      vy: Math.sin(angle) * 1.3,
      life: 0.5,
      maxLife: 0.5,
      colour: 'rgba(255,255,255,0.9)',
      size: 0.045,
    });
  }
}

export function addFloater(game, x, y, text, colour) {
  game.floaters.push({ x, y, text, colour, life: 1.5 });
}

export function formatTime(seconds) {
  const safe = Math.max(0, seconds);
  const minutes = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe * 10) % 10);
  return `${minutes}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function formatPar(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return secs ? `${minutes}:${String(secs).padStart(2, '0')}` : `${minutes}:00`;
}
