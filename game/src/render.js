// render.js — draws the sunken garden itself: teal water channels, sandstone
// walls topped with hedges and coral, the brass key, pearls, sluice gates,
// currents, the golden exit gate and the little paper boat. Everything is
// canvas shapes; there are no images. The whole maze is always on screen so
// the route, the exit and the charted water read at a glance.

import { BOARD, COLOURS, VIEW, font } from './config.js';
import { cellNoise } from './random.js';

/** Pixel geometry of the maze board for a given maze size. */
export function boardGeometry(maze) {
  const cell = Math.min(BOARD.width / maze.cols, BOARD.height / maze.rows);
  const width = cell * maze.cols;
  const height = cell * maze.rows;
  return {
    cell,
    width,
    height,
    ox: BOARD.x + (BOARD.width - width) / 2,
    oy: BOARD.y + (BOARD.height - height) / 2,
  };
}

export function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

function drawBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#fdf0c8');
  grad.addColorStop(0.55, '#f7e3ac');
  grad.addColorStop(1, '#eed391');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(201, 164, 92, 0.16)';
  for (let i = 0; i < 90; i++) {
    const x = cellNoise(7, i, 3) * VIEW.width;
    const y = cellNoise(7, i, 9) * VIEW.height;
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + cellNoise(7, i, 5) * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWater(ctx, game, geo) {
  const { maze } = game;
  ctx.save();
  roundRectPath(ctx, geo.ox - 10, geo.oy - 10, geo.width + 20, geo.height + 20, 18);
  ctx.fillStyle = COLOURS.sandDark;
  ctx.fill();
  roundRectPath(ctx, geo.ox - 5, geo.oy - 5, geo.width + 10, geo.height + 10, 14);
  ctx.fillStyle = COLOURS.sand;
  ctx.fill();
  roundRectPath(ctx, geo.ox, geo.oy, geo.width, geo.height, 10);
  ctx.clip();
  const grad = ctx.createLinearGradient(geo.ox, geo.oy, geo.ox + geo.width, geo.oy + geo.height);
  grad.addColorStop(0, COLOURS.waterLight);
  grad.addColorStop(0.45, COLOURS.water);
  grad.addColorStop(1, COLOURS.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(geo.ox, geo.oy, geo.width, geo.height);

  // Sun shimmer: a short bright arc drifting in each cell, seeded per cell.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = Math.max(1.4, geo.cell * 0.045);
  ctx.lineCap = 'round';
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const n = cellNoise(maze.seed, x, y, 11);
      const drift = Math.sin(game.animTime * 1.4 + n * 12) * geo.cell * 0.08;
      const cx = geo.ox + (x + 0.3 + n * 0.4) * geo.cell + drift;
      const cy = geo.oy + (y + 0.28 + cellNoise(maze.seed, x, y, 12) * 0.44) * geo.cell;
      ctx.beginPath();
      ctx.arc(cx, cy, geo.cell * (0.13 + n * 0.08), Math.PI * 1.15, Math.PI * 1.75);
      ctx.stroke();
    }
  }

  // Lily pads in a few quiet corners.
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (cellNoise(maze.seed, x, y, 21) < 0.86) continue;
      const cx = geo.ox + (x + 0.24) * geo.cell;
      const cy = geo.oy + (y + 0.76) * geo.cell;
      ctx.fillStyle = 'rgba(46, 140, 74, 0.85)';
      ctx.beginPath();
      ctx.arc(cx, cy, geo.cell * 0.15, 0.5, Math.PI * 2 - 0.5);
      ctx.lineTo(cx, cy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = COLOURS.coralPink;
      ctx.beginPath();
      ctx.arc(cx, cy - geo.cell * 0.05, geo.cell * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Uncharted water sits under a warm haze; charted water is bright and clear. */
function drawChartHaze(ctx, game, geo) {
  const { maze } = game;
  ctx.fillStyle = 'rgba(247, 227, 172, 0.30)';
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (game.explored.has(`${x},${y}`)) continue;
      ctx.fillRect(geo.ox + x * geo.cell, geo.oy + y * geo.cell, geo.cell, geo.cell);
    }
  }
  // The sailed trail, charted in foam-white on the water.
  if (game.trail.length > 1) {
    ctx.strokeStyle = 'rgba(255,255,255,0.38)';
    ctx.lineWidth = Math.max(2, geo.cell * 0.07);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    game.trail.forEach((point, i) => {
      const px = geo.ox + point.x * geo.cell;
      const py = geo.oy + point.y * geo.cell;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
}

function drawCurrents(ctx, game, geo) {
  const { maze } = game;
  for (const [key, dir] of maze.currents) {
    const [x, y] = key.split(',').map(Number);
    const cx = geo.ox + (x + 0.5) * geo.cell;
    const cy = geo.oy + (y + 0.5) * geo.cell;
    const angle = Math.atan2(dir.dy, dir.dx);
    for (let i = 0; i < 3; i++) {
      const phase = ((game.animTime * 0.9 + i / 3) % 1) - 0.5;
      const px = cx + dir.dx * phase * geo.cell * 0.72;
      const py = cy + dir.dy * phase * geo.cell * 0.72;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle);
      ctx.strokeStyle = `rgba(255,255,255,${0.85 - Math.abs(phase) * 0.9})`;
      ctx.lineWidth = Math.max(2, geo.cell * 0.075);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-geo.cell * 0.13, -geo.cell * 0.16);
      ctx.lineTo(geo.cell * 0.1, 0);
      ctx.lineTo(-geo.cell * 0.13, geo.cell * 0.16);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawLabel(ctx, x, y, text, fill = 'rgba(13, 79, 87, 0.92)') {
  ctx.font = font(800, 12.5);
  const w = ctx.measureText(text).width + 16;
  roundRectPath(ctx, x - w / 2, y - 11, w, 22, 11);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
}

function drawPearls(ctx, game, geo) {
  for (const pearl of game.maze.pearls) {
    if (pearl.taken) continue;
    const cx = geo.ox + (pearl.x + 0.5) * geo.cell;
    const cy = geo.oy + (pearl.y + 0.56) * geo.cell;
    const r = geo.cell * 0.17;
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.9 + Math.sin(game.animTime * 3 + pearl.x) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    // Open shell.
    ctx.fillStyle = '#ffb7c5';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.55, r * 1.25, r * 0.62, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#ff8fab';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.5, r * 1.25, r * 0.62, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    // The pearl.
    const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.1, cx, cy, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.7, '#ffeef4');
    grad.addColorStop(1, '#f3c6d4');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.15, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawKeyShape(ctx, cx, cy, size, angle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle = COLOURS.brass;
  ctx.fillStyle = COLOURS.goldLight;
  ctx.lineWidth = size * 0.16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-size * 0.34, 0, size * 0.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.08, 0);
  ctx.lineTo(size * 0.62, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(size * 0.38, 0);
  ctx.lineTo(size * 0.38, size * 0.3);
  ctx.moveTo(size * 0.62, 0);
  ctx.lineTo(size * 0.62, size * 0.38);
  ctx.stroke();
  ctx.restore();
}

function drawKey(ctx, game, geo) {
  if (game.hasKey) return;
  const { key } = game.maze;
  const cx = geo.ox + (key.x + 0.5) * geo.cell;
  const bob = Math.sin(game.animTime * 2.6) * geo.cell * 0.05;
  const cy = geo.oy + (key.y + 0.5) * geo.cell + bob;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, geo.cell * 0.85);
  glow.addColorStop(0, 'rgba(255, 217, 100, 0.85)');
  glow.addColorStop(1, 'rgba(255, 217, 100, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, geo.cell * 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, geo.cell * (0.36 + Math.sin(game.animTime * 3.2) * 0.035), 0, Math.PI * 2);
  ctx.stroke();
  drawKeyShape(ctx, cx, cy, geo.cell * 0.62, -0.6);
}

function drawLever(ctx, game, geo) {
  const { lever } = game.maze;
  const cx = geo.ox + (lever.x + 0.5) * geo.cell;
  const cy = geo.oy + (lever.y + 0.58) * geo.cell;
  const s = geo.cell;
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6d3b';
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.16, s * 0.3, s * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a45c';
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.11, s * 0.3, s * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  const lean = game.sluiceOpen ? 0.62 : -0.62;
  const tipX = cx + Math.sin(lean) * s * 0.52;
  const tipY = cy + s * 0.08 - Math.cos(lean) * s * 0.52;
  ctx.strokeStyle = '#6d4c1f';
  ctx.lineWidth = Math.max(3, s * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.08);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = COLOURS.red;
  ctx.beginPath();
  ctx.arc(tipX, tipY, s * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(tipX - s * 0.05, tipY - s * 0.05, s * 0.045, 0, Math.PI * 2);
  ctx.fill();
}

function drawGate(ctx, game, geo) {
  const { gate } = game.maze;
  const cx = geo.ox + (gate.x + 0.5) * geo.cell;
  const cy = geo.oy + (gate.y + 0.58) * geo.cell;
  const s = geo.cell * 0.86;
  const pulse = 0.75 + Math.sin(game.animTime * 3) * 0.25;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 1.25);
  glow.addColorStop(0, `rgba(255, 217, 100, ${0.75 * pulse})`);
  glow.addColorStop(1, 'rgba(255, 217, 100, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 1.25, 0, Math.PI * 2);
  ctx.fill();
  // Sunlit doorway behind the bars.
  ctx.fillStyle = game.hasKey ? '#fff3b0' : '#ffe08a';
  roundRectPath(ctx, cx - s * 0.34, cy - s * 0.42, s * 0.68, s * 0.84, s * 0.3);
  ctx.fill();
  // Pillars and arch.
  ctx.fillStyle = COLOURS.gold;
  ctx.strokeStyle = COLOURS.goldDeep;
  ctx.lineWidth = Math.max(1.6, s * 0.045);
  for (const side of [-1, 1]) {
    roundRectPath(ctx, cx + side * s * 0.42 - s * 0.09, cy - s * 0.46, s * 0.18, s * 0.92, s * 0.07);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + side * s * 0.42, cy - s * 0.52, s * 0.11, 0, Math.PI * 2);
    ctx.fillStyle = COLOURS.goldLight;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLOURS.gold;
  }
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.34, s * 0.44, Math.PI, Math.PI * 2);
  ctx.lineWidth = s * 0.17;
  ctx.strokeStyle = COLOURS.gold;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.34, s * 0.44, Math.PI, Math.PI * 2);
  ctx.lineWidth = s * 0.06;
  ctx.strokeStyle = COLOURS.goldLight;
  ctx.stroke();
  if (game.hasKey) {
    // Doors swung flat against the pillars; the doorway itself glows open.
    ctx.fillStyle = 'rgba(201, 138, 10, 0.95)';
    for (const side of [-1, 1]) {
      roundRectPath(
        ctx,
        cx + side * s * 0.36 - s * 0.045,
        cy - s * 0.38,
        s * 0.09,
        s * 0.78,
        s * 0.04,
      );
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    for (let i = 0; i < 5; i++) {
      const sx = cx + Math.sin(game.animTime * 2.2 + i * 1.7) * s * 0.2;
      const sy = cy + s * 0.32 - ((game.animTime * 0.35 + i * 0.2) % 1) * s * 0.66;
      ctx.beginPath();
      ctx.arc(sx, sy, s * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Locked bars plus a padlock: the way out is visible but shut.
    ctx.strokeStyle = COLOURS.goldDeep;
    ctx.lineWidth = Math.max(2.4, s * 0.07);
    ctx.lineCap = 'round';
    for (const off of [-0.22, -0.08, 0.08, 0.22]) {
      ctx.beginPath();
      ctx.moveTo(cx + off * s, cy - s * 0.36);
      ctx.lineTo(cx + off * s, cy + s * 0.4);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a5a00';
    roundRectPath(ctx, cx - s * 0.14, cy - s * 0.02, s * 0.28, s * 0.26, s * 0.05);
    ctx.fill();
    ctx.strokeStyle = '#8a5a00';
    ctx.lineWidth = Math.max(2.4, s * 0.06);
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.02, s * 0.1, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(cx, cy + s * 0.1, s * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Name tags for the things worth finding, drawn after the walls so a hedge
 * can never swallow the words. The gate sits in the top-right corner, so its
 * tag hangs to the lower-left where there is water to read it against.
 */
function drawFeatureLabels(ctx, game, geo) {
  const { maze } = game;
  const cell = geo.cell;
  if (!game.hasKey) {
    drawLabel(
      ctx,
      geo.ox + (maze.key.x + 0.5) * cell,
      geo.oy + (maze.key.y + 1.08) * cell,
      'BRASS KEY',
      'rgba(146, 96, 4, 0.94)',
    );
  }
  drawLabel(
    ctx,
    geo.ox + (maze.lever.x + 0.5) * cell,
    geo.oy + (maze.lever.y - 0.08) * cell,
    game.sluiceOpen ? 'SLUICES OPEN' : 'SLUICE LEVER',
  );
  drawLabel(
    ctx,
    geo.ox + (maze.gate.x - 1.0) * cell,
    geo.oy + (maze.gate.y + 0.52) * cell,
    game.hasKey ? 'GOLDEN GATE · OPEN' : 'GOLDEN GATE · LOCKED',
    'rgba(146, 96, 4, 0.94)',
  );
  drawLabel(
    ctx,
    geo.ox + (maze.start.x + 0.6) * cell,
    geo.oy + (maze.start.y + 0.1) * cell,
    'START',
  );
}

function drawSluice(ctx, game, geo, seg) {
  const x1 = geo.ox + seg.x1 * geo.cell;
  const y1 = geo.oy + seg.y1 * geo.cell;
  const x2 = geo.ox + seg.x2 * geo.cell;
  const y2 = geo.oy + seg.y2 * geo.cell;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const vertical = seg.x1 === seg.x2;
  const length = geo.cell * 0.96;
  const width = geo.cell * 0.34;
  ctx.save();
  ctx.translate(mx, my);
  if (!vertical) ctx.rotate(Math.PI / 2);
  if (game.sluiceOpen) ctx.translate(geo.cell * 0.34, 0);
  // Wooden planks with iron bands.
  ctx.fillStyle = game.sluiceOpen ? 'rgba(146, 104, 54, 0.82)' : '#926836';
  roundRectPath(ctx, -width / 2, -length / 2, width, length, 4);
  ctx.fill();
  ctx.strokeStyle = '#6d4c1f';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(70, 45, 15, 0.65)';
  ctx.lineWidth = Math.max(1.6, geo.cell * 0.04);
  for (const off of [-0.3, 0, 0.3]) {
    ctx.beginPath();
    ctx.moveTo(-width / 2, off * geo.cell);
    ctx.lineTo(width / 2, off * geo.cell);
    ctx.stroke();
  }
  ctx.fillStyle = '#5b6670';
  ctx.fillRect(-width / 2, -geo.cell * 0.07, width, geo.cell * 0.14);
  ctx.restore();
  if (game.sluiceOpen) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = font(900, Math.max(13, geo.cell * 0.4));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(vertical ? '⇄' : '⇅', mx, my);
  }
}

function drawWalls(ctx, game, geo) {
  const thickness = Math.max(9, geo.cell * 0.3);
  const plain = game.walls.filter((seg) => !seg.sluice);
  const passes = [
    { dy: thickness * 0.34, colour: 'rgba(120, 84, 30, 0.35)', width: thickness },
    { dy: thickness * 0.16, colour: COLOURS.stoneShade, width: thickness },
    { dy: 0, colour: COLOURS.stone, width: thickness },
    { dy: -thickness * 0.2, colour: COLOURS.stoneTop, width: thickness * 0.55 },
  ];
  ctx.lineCap = 'round';
  for (const pass of passes) {
    ctx.strokeStyle = pass.colour;
    ctx.lineWidth = pass.width;
    ctx.beginPath();
    for (const seg of plain) {
      ctx.moveTo(geo.ox + seg.x1 * geo.cell, geo.oy + seg.y1 * geo.cell + pass.dy);
      ctx.lineTo(geo.ox + seg.x2 * geo.cell, geo.oy + seg.y2 * geo.cell + pass.dy);
    }
    ctx.stroke();
  }
  // Hedge blobs and coral along the wall tops, seeded by segment position.
  for (const seg of plain) {
    const seedBase = seg.x1 * 31 + seg.y1 * 57 + seg.x2 * 13 + seg.y2 * 7;
    for (let i = 0; i < 3; i++) {
      const t = 0.18 + i * 0.32 + cellNoise(game.maze.seed, seedBase, i, 31) * 0.12;
      const px = geo.ox + (seg.x1 + (seg.x2 - seg.x1) * t) * geo.cell;
      const py = geo.oy + (seg.y1 + (seg.y2 - seg.y1) * t) * geo.cell - thickness * 0.22;
      const n = cellNoise(game.maze.seed, seedBase, i, 32);
      if (n < 0.42) {
        ctx.fillStyle = n < 0.2 ? COLOURS.hedgeDark : COLOURS.hedge;
        ctx.beginPath();
        ctx.arc(px, py, thickness * (0.3 + n * 0.35), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = COLOURS.hedgeLight;
        ctx.beginPath();
        ctx.arc(px - thickness * 0.1, py - thickness * 0.12, thickness * 0.16, 0, Math.PI * 2);
        ctx.fill();
      } else if (n > 0.9) {
        ctx.fillStyle = n > 0.95 ? COLOURS.coralPink : COLOURS.coral;
        ctx.beginPath();
        ctx.arc(px, py, thickness * 0.17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff1f2';
        ctx.beginPath();
        ctx.arc(px, py, thickness * 0.07, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  for (const seg of game.walls) {
    if (seg.sluice) drawSluice(ctx, game, geo, seg);
  }
}

function drawStartDock(ctx, game, geo) {
  const { start } = game.maze;
  const cx = geo.ox + (start.x + 0.5) * geo.cell;
  const cy = geo.oy + (start.y + 0.82) * geo.cell;
  ctx.fillStyle = '#926836';
  roundRectPath(ctx, cx - geo.cell * 0.42, cy - geo.cell * 0.09, geo.cell * 0.84, geo.cell * 0.18, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,45,15,0.6)';
  ctx.lineWidth = 1.6;
  for (const off of [-0.24, 0, 0.24]) {
    ctx.beginPath();
    ctx.moveTo(cx + off * geo.cell, cy - geo.cell * 0.09);
    ctx.lineTo(cx + off * geo.cell, cy + geo.cell * 0.09);
    ctx.stroke();
  }
}

function drawBoat(ctx, game, geo) {
  const { boat } = game;
  const cx = geo.ox + boat.x * geo.cell;
  const cy = geo.oy + boat.y * geo.cell;
  const s = geo.cell;
  // Wake rings trailing behind.
  const speed = Math.hypot(boat.vx, boat.vy);
  for (let i = 1; i <= 3; i++) {
    const back = i * s * 0.2;
    const wx = cx - Math.cos(boat.angle) * back;
    const wy = cy - Math.sin(boat.angle) * back;
    ctx.strokeStyle = `rgba(255,255,255,${0.5 - i * 0.13})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(wx, wy, s * (0.16 + i * 0.09), s * (0.09 + i * 0.05), boat.angle, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Soft shadow on the water.
  ctx.fillStyle = 'rgba(6, 60, 66, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx + s * 0.06, cy + s * 0.16, s * 0.34, s * 0.16, boat.angle, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(boat.angle + Math.PI / 2);
  const bob = Math.sin(game.animTime * 3.4) * s * 0.02;
  ctx.translate(0, bob);
  const tilt = Math.max(-0.16, Math.min(0.16, speed * 0.03)) * Math.sin(game.animTime * 5);
  ctx.rotate(tilt);
  // Paper hull: folded white boat with a red waterline.
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(23,63,58,0.55)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.42);
  ctx.lineTo(s * 0.34, s * 0.22);
  ctx.lineTo(s * 0.16, s * 0.34);
  ctx.lineTo(-s * 0.16, s * 0.34);
  ctx.lineTo(-s * 0.34, s * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLOURS.red;
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, s * 0.22);
  ctx.lineTo(s * 0.34, s * 0.22);
  ctx.lineTo(s * 0.16, s * 0.34);
  ctx.lineTo(-s * 0.16, s * 0.34);
  ctx.closePath();
  ctx.fill();
  // Sail with a red stripe.
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.4);
  ctx.lineTo(s * 0.26, s * 0.16);
  ctx.lineTo(0, s * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLOURS.red;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.22);
  ctx.lineTo(s * 0.16, s * 0.05);
  ctx.lineTo(0, s * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = Math.max(2, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.44);
  ctx.lineTo(0, s * 0.24);
  ctx.stroke();
  // Pennant.
  ctx.fillStyle = COLOURS.gold;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.44);
  ctx.lineTo(s * 0.18, -s * 0.38);
  ctx.lineTo(0, -s * 0.32);
  ctx.closePath();
  ctx.fill();
  if (game.hasKey) drawKeyShape(ctx, s * 0.2, s * 0.3, s * 0.34, -0.5);
  ctx.restore();
}

function drawParticlesAndFloaters(ctx, game, geo) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(geo.ox + p.x * geo.cell, geo.oy + p.y * geo.cell, p.size * geo.cell, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = font(800, 17);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const floater of game.floaters) {
    const rise = (1.5 - floater.life) * geo.cell * 0.55;
    const x = geo.ox + floater.x * geo.cell;
    const y = geo.oy + floater.y * geo.cell - rise;
    ctx.globalAlpha = Math.min(1, floater.life);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(13,79,87,0.85)';
    ctx.strokeText(floater.text, x, y);
    ctx.fillStyle = floater.colour;
    ctx.fillText(floater.text, x, y);
  }
  ctx.globalAlpha = 1;
}

/** The whole garden scene, before HUD and overlays. */
export function drawScene(ctx, game) {
  const geo = boardGeometry(game.maze);
  drawBackdrop(ctx);
  drawWater(ctx, game, geo);
  drawCurrents(ctx, game, geo);
  drawChartHaze(ctx, game, geo);
  drawPearls(ctx, game, geo);
  drawWalls(ctx, game, geo);
  // Gate, key and lever sit proud of the walls: they are the landmarks, and a
  // hedge must never hide the way out.
  drawGate(ctx, game, geo);
  drawKey(ctx, game, geo);
  drawLever(ctx, game, geo);
  drawStartDock(ctx, game, geo);
  drawFeatureLabels(ctx, game, geo);
  drawBoat(ctx, game, geo);
  drawParticlesAndFloaters(ctx, game, geo);
  return geo;
}
