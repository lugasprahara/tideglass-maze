// main.js — wires everything together: the frame loop, boat movement with wall
// collision, currents, pickups, the sluice lever, click-to-sail pathfinding and
// phase changes (title → sailing → garden done → next garden).

import { BOAT } from './config.js';
import { setMuted, sounds, unlockAudio } from './audio.js';
import { drawHud } from './hud.js';
import { attachInput } from './input.js';
import { bfsPath } from './pathfind.js';
import { boardGeometry, drawScene } from './render.js';
import { applyShot } from './shots.js';
import {
  PHASE, addFloater, advanceGarden, chartAround, createGame, finishGarden,
  loadGarden, restartRun, setMessage, spawnSparkles, spawnSplash,
} from './state.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0
  ? Math.floor(seedParam)
  : (Date.now() % 900000) + 1000;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const game = createGame(seed);
const shot = params.get('shot');
if (shot) applyShot(game, shot);

function toggleSluices() {
  game.sluiceOpen = !game.sluiceOpen;
  game.leverCooldown = 1.2;
  const { lever } = game.maze;
  spawnSparkles(game, lever.x + 0.5, lever.y + 0.5, '#7fe3d0', 16);
  sounds.lever();
  setMessage(
    game,
    game.sluiceOpen
      ? 'Sluice gates open — shortcuts through the walls!'
      : 'Sluice gates closed again.',
  );
}

function confirm() {
  unlockAudio();
  if (game.phase === PHASE.TITLE) {
    game.phase = PHASE.SAILING;
    setMessage(game, 'Find the brass key, then sail for the golden gate.');
    sounds.splash();
  } else if (game.phase === PHASE.GARDEN_DONE) {
    advanceGarden(game);
    sounds.splash();
  } else if (game.phase === PHASE.ALL_DONE) {
    restartRun(game, (Date.now() % 900000) + 1000);
    sounds.splash();
  }
}

const input = attachInput(canvas, {
  onAnyKey: unlockAudio,
  onConfirm: confirm,
  onPause() {
    if (game.phase === PHASE.SAILING) game.phase = PHASE.PAUSED;
    else if (game.phase === PHASE.PAUSED) game.phase = PHASE.SAILING;
  },
  onRestart() {
    if (game.phase === PHASE.SAILING || game.phase === PHASE.PAUSED) {
      loadGarden(game, game.gardenIndex);
      game.phase = PHASE.SAILING;
      setMessage(game, 'Garden reset — fresh water, same chart.');
    }
  },
  onMute() {
    game.muted = !game.muted;
    setMuted(game.muted);
    setMessage(game, game.muted ? 'Sound off.' : 'Sound on.');
  },
  onLever() {
    if (game.phase !== PHASE.SAILING || game.leverCooldown > 0) return;
    const { lever } = game.maze;
    const dist = Math.hypot(game.boat.x - (lever.x + 0.5), game.boat.y - (lever.y + 0.5));
    if (dist < 1.3) toggleSluices();
  },
  onPointer(x, y) {
    unlockAudio();
    if (game.phase !== PHASE.SAILING) {
      confirm();
      return;
    }
    const geo = boardGeometry(game.maze);
    const cellX = Math.floor((x - geo.ox) / geo.cell);
    const cellY = Math.floor((y - geo.oy) / geo.cell);
    if (cellX < 0 || cellY < 0 || cellX >= game.maze.cols || cellY >= game.maze.rows) return;
    const from = { x: Math.floor(game.boat.x), y: Math.floor(game.boat.y) };
    const path = bfsPath(game.maze, from, { x: cellX, y: cellY }, {
      sluiceOpen: game.sluiceOpen,
      allowGate: game.hasKey,
    });
    if (!path || path.length < 2) {
      if (cellX === game.maze.gate.x && cellY === game.maze.gate.y && !game.hasKey) {
        setMessage(game, 'The golden gate is locked — fetch the brass key first!');
        sounds.locked();
      }
      return;
    }
    game.clickPath = path.slice(1);
    setMessage(game, 'Course charted — sailing there now.');
    sounds.splash();
  },
});

/** Push the boat out of any wall segment it overlaps; returns impact speed. */
function resolveWalls() {
  const { boat } = game;
  let impact = 0;
  for (const seg of game.walls) {
    if (seg.sluice && game.sluiceOpen) continue;
    const dx = seg.x2 - seg.x1;
    const dy = seg.y2 - seg.y1;
    const lengthSq = dx * dx + dy * dy;
    let t = lengthSq ? ((boat.x - seg.x1) * dx + (boat.y - seg.y1) * dy) / lengthSq : 0;
    t = Math.max(0, Math.min(1, t));
    const nearX = seg.x1 + dx * t;
    const nearY = seg.y1 + dy * t;
    const pushX = boat.x - nearX;
    const pushY = boat.y - nearY;
    const dist = Math.hypot(pushX, pushY);
    if (dist >= BOAT.radius || dist === 0) continue;
    const nx = pushX / dist;
    const ny = pushY / dist;
    boat.x = nearX + nx * BOAT.radius;
    boat.y = nearY + ny * BOAT.radius;
    const intoWall = -(boat.vx * nx + boat.vy * ny);
    if (intoWall > 0) {
      impact = Math.max(impact, intoWall);
      boat.vx += nx * intoWall;
      boat.vy += ny * intoWall;
    }
  }
  return impact;
}

function checkPickupsAndGate() {
  const { boat, maze } = game;
  for (const pearl of maze.pearls) {
    if (pearl.taken) continue;
    if (Math.hypot(boat.x - (pearl.x + 0.5), boat.y - (pearl.y + 0.5)) < 0.48) {
      pearl.taken = true;
      game.pearlsHeld++;
      spawnSparkles(game, pearl.x + 0.5, pearl.y + 0.5, '#ffd7e6', 14);
      addFloater(game, pearl.x + 0.5, pearl.y + 0.2, '+1 PEARL', '#ffe3ef');
      sounds.pearl();
      setMessage(game, `Pearl gathered — ${game.pearlsHeld} of ${maze.pearls.length}.`);
    }
  }
  if (!game.hasKey && Math.hypot(boat.x - (maze.key.x + 0.5), boat.y - (maze.key.y + 0.5)) < 0.52) {
    game.hasKey = true;
    spawnSparkles(game, maze.key.x + 0.5, maze.key.y + 0.5, '#ffd964', 22);
    addFloater(game, maze.key.x + 0.5, maze.key.y + 0.1, 'BRASS KEY!', '#ffe9a8');
    sounds.key();
    setMessage(game, 'Brass key in hand — the golden gate will open!');
  }
  const cellX = Math.floor(boat.x);
  const cellY = Math.floor(boat.y);
  if (cellX === maze.lever.x && cellY === maze.lever.y && game.leverCooldown <= 0) {
    toggleSluices();
  }
  if (cellX === maze.gate.x && cellY === maze.gate.y && game.hasKey) {
    spawnSparkles(game, boat.x, boat.y, '#ffd964', 30);
    sounds.win();
    finishGarden(game);
  }
}

function updateSailing(dt) {
  const { boat, maze } = game;
  game.elapsed += dt;
  game.bumpCooldown = Math.max(0, game.bumpCooldown - dt);
  game.leverCooldown = Math.max(0, game.leverCooldown - dt);

  const keys = input.sailVector();
  let wantX = 0;
  let wantY = 0;
  let speed = keys.brisk ? BOAT.briskSpeed : BOAT.sailSpeed;
  if (keys.active) {
    game.clickPath = [];
    wantX = keys.dx;
    wantY = keys.dy;
  } else if (game.clickPath.length) {
    const target = game.clickPath[0];
    const tx = target.x + 0.5 - boat.x;
    const ty = target.y + 0.5 - boat.y;
    const dist = Math.hypot(tx, ty);
    if (dist < 0.14) {
      game.clickPath.shift();
    } else {
      wantX = tx / dist;
      wantY = ty / dist;
      speed = BOAT.sailSpeed;
    }
  }

  // Currents shove the boat whether it steers or not.
  const cellKey = `${Math.floor(boat.x)},${Math.floor(boat.y)}`;
  const current = maze.currents.get(cellKey);
  const pushX = current ? current.dx * 1.7 : 0;
  const pushY = current ? current.dy * 1.7 : 0;

  const targetVx = wantX * speed + pushX;
  const targetVy = wantY * speed + pushY;
  const blend = Math.min(1, BOAT.accel * dt / Math.max(1, speed));
  boat.vx += (targetVx - boat.vx) * blend;
  boat.vy += (targetVy - boat.vy) * blend;

  const prevX = boat.x;
  const prevY = boat.y;
  boat.x += boat.vx * dt;
  boat.y += boat.vy * dt;

  // The locked gate cell is solid until the key is held.
  if (!game.hasKey && Math.floor(boat.x) === maze.gate.x && Math.floor(boat.y) === maze.gate.y) {
    boat.x = prevX;
    boat.y = prevY;
    boat.vx *= -0.25;
    boat.vy *= -0.25;
    if (game.bumpCooldown <= 0) {
      game.bumpCooldown = BOAT.bumpCooldownSeconds;
      sounds.locked();
      setMessage(game, 'Locked! The golden gate needs the brass key.');
      spawnSplash(game, boat.x, boat.y);
    }
  }

  const impact = resolveWalls();
  if (impact > 1.5 && game.bumpCooldown <= 0) {
    game.bumpCooldown = BOAT.bumpCooldownSeconds;
    game.bumps++;
    game.elapsed += BOAT.bumpPenaltySeconds;
    addFloater(game, boat.x, boat.y - 0.45, '+0.5s BUMP', '#ffb3ab');
    spawnSplash(game, boat.x, boat.y);
    sounds.bump();
  }

  const boatSpeed = Math.hypot(boat.vx, boat.vy);
  if (boatSpeed > 0.25) {
    const targetAngle = Math.atan2(boat.vy, boat.vx);
    let turn = targetAngle - boat.angle;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    boat.angle += turn * Math.min(1, dt * 10);
  }

  const cellX = Math.floor(boat.x);
  const cellY = Math.floor(boat.y);
  if (cellX !== boat.cellX || cellY !== boat.cellY) {
    boat.cellX = cellX;
    boat.cellY = cellY;
    game.steps++;
    chartAround(game, cellX, cellY);
  }
  const lastTrail = game.trail[game.trail.length - 1];
  if (!lastTrail || Math.hypot(boat.x - lastTrail.x, boat.y - lastTrail.y) > 0.09) {
    game.trail.push({ x: boat.x, y: boat.y });
    if (game.trail.length > 260) game.trail.shift();
  }

  checkPickupsAndGate();
}

function updateEffects(dt) {
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 1.6 * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const floater of game.floaters) floater.life -= dt;
  game.floaters = game.floaters.filter((f) => f.life > 0);
}

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!game.shotMode && game.phase !== PHASE.PAUSED) {
    game.animTime += dt;
    if (game.phase === PHASE.SAILING) updateSailing(dt);
    updateEffects(dt);
  }
  drawScene(ctx, game);
  drawHud(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
