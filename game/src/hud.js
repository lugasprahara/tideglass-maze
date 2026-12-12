// hud.js — the frame around the garden: top bar (garden, timer, steps, pearls,
// key, par), the side panel (chart, goal checklist, legend, controls) and the
// title / pause / finish cards. Big type throughout: the timer and counters
// must stay legible when the screenshot is shrunk to a thumbnail.

import { COLOURS, PANEL, TOPBAR, font } from './config.js';
import { drawChart } from './minimap.js';
import { boardGeometry, drawKeyShape, roundRectPath } from './render.js';
import { PHASE, chartPercent, formatPar, formatTime, gardenOf } from './state.js';

function panelBox(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(120, 84, 30, 0.35)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.fillStyle = COLOURS.panel;
  ctx.fill();
  ctx.restore();
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function statBlock(ctx, x, y, label, value, valueColour = COLOURS.ink) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = font(800, 12.5);
  ctx.fillStyle = 'rgba(23,63,58,0.62)';
  ctx.fillText(label, x, y - 13);
  ctx.font = font(900, 27);
  ctx.fillStyle = valueColour;
  ctx.fillText(value, x, y + 12);
  return ctx.measureText(value).width;
}

export function drawTopBar(ctx, game) {
  panelBox(ctx, TOPBAR.x, TOPBAR.y, TOPBAR.width, TOPBAR.height);
  const garden = gardenOf(game);
  const midY = TOPBAR.y + TOPBAR.height / 2;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = font(900, 25);
  ctx.fillStyle = '#0d4f57';
  ctx.fillText('TIDEGLASS MAZE', TOPBAR.x + 20, midY - 12);
  ctx.font = font(700, 15.5);
  ctx.fillStyle = 'rgba(23,63,58,0.75)';
  ctx.fillText(garden.name, TOPBAR.x + 20, midY + 15);

  let x = TOPBAR.x + 318;
  const overPar = game.elapsed > garden.parSeconds;
  x += Math.max(118, statBlock(ctx, x, midY, 'TIME', formatTime(game.elapsed), overPar ? COLOURS.red : COLOURS.ink) + 26);
  x += Math.max(104, statBlock(ctx, x, midY, 'STEPS', String(game.steps)) + 26);
  x += Math.max(118, statBlock(ctx, x, midY, 'PEARLS', `${game.pearlsHeld} / ${game.maze.pearls.length}`, '#c2577a') + 26);
  x += Math.max(104, statBlock(ctx, x, midY, 'PAR', formatPar(garden.parSeconds)) + 26);
  statBlock(ctx, x, midY, 'CHARTED', `${chartPercent(game)}%`, '#0e7c86');

  // Key state at the right end: filled gold when held, pale outline when not.
  const keyX = TOPBAR.x + TOPBAR.width - 150;
  ctx.font = font(800, 12.5);
  ctx.fillStyle = 'rgba(23,63,58,0.62)';
  ctx.textAlign = 'left';
  ctx.fillText('BRASS KEY', keyX, midY - 13);
  ctx.globalAlpha = game.hasKey ? 1 : 0.32;
  drawKeyShape(ctx, keyX + 26, midY + 13, 34, -0.35);
  ctx.globalAlpha = 1;
  ctx.font = font(900, 19);
  ctx.fillStyle = game.hasKey ? '#926004' : 'rgba(23,63,58,0.55)';
  ctx.fillText(game.hasKey ? 'HELD' : 'FIND IT', keyX + 64, midY + 13);
}

function checklistRow(ctx, x, y, done, text) {
  ctx.beginPath();
  ctx.arc(x + 9, y, 9, 0, Math.PI * 2);
  ctx.fillStyle = done ? '#3e9b4f' : '#ffffff';
  ctx.fill();
  ctx.strokeStyle = done ? '#2c7a3c' : '#c9b078';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (done) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 4.5, y);
    ctx.lineTo(x + 8, y + 3.6);
    ctx.lineTo(x + 14, y - 4);
    ctx.stroke();
  }
  ctx.font = font(done ? 700 : 800, 16.5);
  ctx.fillStyle = done ? 'rgba(23,63,58,0.6)' : COLOURS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 27, y + 0.5);
}

export function drawSidePanel(ctx, game) {
  panelBox(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height);
  drawChart(ctx, game, PANEL.x + 16, PANEL.y + 16, PANEL.width - 32, 238);

  let y = PANEL.y + 274;
  ctx.font = font(900, 16);
  ctx.fillStyle = COLOURS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('THE VOYAGE', PANEL.x + 20, y);
  y += 28;
  checklistRow(ctx, PANEL.x + 20, y, game.hasKey, 'Fetch the brass key');
  y += 28;
  checklistRow(ctx, PANEL.x + 20, y, game.sluiceOpen, 'Pull the sluice lever (shortcut)');
  y += 28;
  checklistRow(ctx, PANEL.x + 20, y, false, 'Sail out the golden gate');
  y += 28;
  checklistRow(
    ctx, PANEL.x + 20, y,
    game.pearlsHeld >= Math.ceil(game.maze.pearls.length * 0.6),
    `Gather pearls (${game.pearlsHeld}/${game.maze.pearls.length}) for a star`,
  );

  y += 34;
  ctx.fillStyle = 'rgba(227, 207, 159, 0.9)';
  ctx.fillRect(PANEL.x + 20, y - 12, PANEL.width - 40, 2);
  ctx.font = font(700, 14.5);
  ctx.fillStyle = 'rgba(23,63,58,0.82)';
  const lines = [
    'WASD / arrows — sail    Shift — brisk',
    'Click water — chart a course there',
    'Currents (≫) push you along',
    'Bumping a wall costs +0.5s',
    'P pause · R restart · M sound',
  ];
  for (const line of lines) {
    ctx.fillText(line, PANEL.x + 20, y + 6);
    y += 22;
  }

  // Live message ribbon at the panel foot.
  const ribbonY = PANEL.y + PANEL.height - 58;
  roundRectPath(ctx, PANEL.x + 14, ribbonY, PANEL.width - 28, 44, 10);
  ctx.fillStyle = '#0d4f57';
  ctx.fill();
  ctx.font = font(800, 15.5);
  ctx.fillStyle = '#fff6dd';
  ctx.textAlign = 'center';
  wrapText(ctx, game.message, PANEL.x + PANEL.width / 2, ribbonY + 22, PANEL.width - 48, 18);
}

function wrapText(ctx, text, cx, cy, maxWidth, lineHeight) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  const shown = lines.slice(0, 2);
  shown.forEach((textLine, i) => {
    ctx.fillText(textLine, cx, cy + (i - (shown.length - 1) / 2) * lineHeight);
  });
}

function card(ctx, game, w, h) {
  const geo = boardGeometry(game.maze);
  const x = geo.ox + (geo.width - w) / 2;
  const y = geo.oy + (geo.height - h) / 2;
  ctx.fillStyle = 'rgba(8, 58, 65, 0.30)';
  roundRectPath(ctx, geo.ox - 6, geo.oy - 6, geo.width + 12, geo.height + 12, 16);
  ctx.fill();
  ctx.save();
  ctx.shadowColor = 'rgba(60, 40, 5, 0.45)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  roundRectPath(ctx, x, y, w, h, 20);
  ctx.fillStyle = 'rgba(255, 250, 240, 0.97)';
  ctx.fill();
  ctx.restore();
  roundRectPath(ctx, x, y, w, h, 20);
  ctx.strokeStyle = COLOURS.gold;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  return { x, y, w, h };
}

function starRow(ctx, cx, y, stars, size = 30) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * (size * 2.3);
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const angle = -Math.PI / 2 + (p * Math.PI) / 5;
      const radius = p % 2 === 0 ? size : size * 0.46;
      const px = x + Math.cos(angle) * radius;
      const py = y + Math.sin(angle) * radius;
      if (p === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = i < stars ? COLOURS.gold : '#e7dcc0';
    ctx.fill();
    ctx.strokeStyle = i < stars ? COLOURS.goldDeep : '#cbbd93';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
}

function drawTitleCard(ctx, game) {
  const { x, y, w } = card(ctx, game, 620, 420);
  const cx = x + w / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font(900, 54);
  ctx.fillStyle = '#0d4f57';
  ctx.fillText('TIDEGLASS MAZE', cx, y + 62);
  ctx.font = font(700, 20);
  ctx.fillStyle = '#926004';
  ctx.fillText('Chart the sunken garden · reach the golden gate', cx, y + 104);

  const rows = [
    ['⛵', 'Sail the paper boat with WASD, arrows, or a click'],
    ['🗝', 'The golden gate is locked — fetch the brass key first'],
    ['🧭', 'Your chart fills in as you sail; pearls hide in dead ends'],
    ['🌊', 'Pull the sluice lever to open shortcuts; ride the currents'],
    ['⏱', 'Beat par in all 3 gardens — wall bumps cost +0.5s'],
  ];
  ctx.textAlign = 'left';
  rows.forEach(([icon, text], i) => {
    const ry = y + 152 + i * 40;
    ctx.font = font(400, 24);
    ctx.fillText(icon, x + 64, ry);
    ctx.font = font(700, 19);
    ctx.fillStyle = COLOURS.ink;
    ctx.fillText(text, x + 108, ry);
  });

  const pulse = 0.9 + Math.sin(game.animTime * 3.4) * 0.1;
  ctx.save();
  ctx.translate(cx, y + 378);
  ctx.scale(pulse, pulse);
  roundRectPath(ctx, -205, -25, 410, 50, 25);
  ctx.fillStyle = '#0e7c86';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.font = font(900, 21);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS ENTER OR CLICK TO SAIL', 0, 1);
  ctx.restore();
}

function drawPauseCard(ctx, game) {
  const { x, y, w } = card(ctx, game, 420, 210);
  const cx = x + w / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font(900, 44);
  ctx.fillStyle = '#0d4f57';
  ctx.fillText('PAUSED', cx, y + 66);
  ctx.font = font(700, 19);
  ctx.fillStyle = COLOURS.ink;
  ctx.fillText('The tide waits for no boat… well, just this once.', cx, y + 116);
  ctx.font = font(800, 18);
  ctx.fillStyle = '#0e7c86';
  ctx.fillText('P / Esc to resume · R to restart garden', cx, y + 158);
}

function drawFinishCard(ctx, game) {
  const result = game.lastResult;
  const allDone = game.phase === PHASE.ALL_DONE;
  const { x, y, w } = card(ctx, game, 600, 440);
  const cx = x + w / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font(900, 42);
  ctx.fillStyle = '#0d4f57';
  ctx.fillText(allDone ? 'THE CHART IS COMPLETE!' : 'GARDEN CHARTED!', cx, y + 54);
  ctx.font = font(700, 19);
  ctx.fillStyle = '#926004';
  ctx.fillText(
    allDone
      ? 'All three sunken gardens sailed, key to golden gate.'
      : `${gardenOf(game).name} — out through the golden gate.`,
    cx, y + 94,
  );
  starRow(ctx, cx, y + 146, allDone ? Math.round(game.totals.stars / 3) : result.stars);

  const stats = allDone
    ? [
        ['TOTAL TIME', formatTime(game.totals.time)],
        ['TOTAL STEPS', String(game.totals.steps)],
        ['PEARLS', `${game.totals.pearls} / ${game.totals.pearlsTotal}`],
        ['STARS', `${game.totals.stars} / 9`],
      ]
    : [
        ['TIME', `${formatTime(result.time)}  (par ${formatPar(result.parSeconds)})`],
        ['STEPS', String(result.steps)],
        ['PEARLS', `${result.pearls} / ${result.pearlsTotal}`],
        ['CHARTED', `${result.chart}%`],
      ];
  stats.forEach(([label, value], i) => {
    const colX = cx + (i % 2 === 0 ? -150 : 150);
    const rowY = y + 216 + Math.floor(i / 2) * 74;
    ctx.font = font(800, 14);
    ctx.fillStyle = 'rgba(23,63,58,0.62)';
    ctx.fillText(label, colX, rowY);
    ctx.font = font(900, 34);
    ctx.fillStyle = COLOURS.ink;
    ctx.fillText(value, colX, rowY + 30);
  });

  const pulse = 0.92 + Math.sin(game.animTime * 3.4) * 0.08;
  ctx.save();
  ctx.translate(cx, y + 398);
  ctx.scale(pulse, pulse);
  roundRectPath(ctx, -190, -24, 380, 48, 24);
  ctx.fillStyle = '#0e7c86';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.font = font(900, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(allDone ? 'ENTER — SAIL A NEW CHART' : 'ENTER — NEXT GARDEN', 0, 1);
  ctx.restore();
}

/** Top bar, side panel and whichever card the current phase needs. */
export function drawHud(ctx, game) {
  drawTopBar(ctx, game);
  drawSidePanel(ctx, game);
  if (game.phase === PHASE.TITLE) drawTitleCard(ctx, game);
  else if (game.phase === PHASE.PAUSED) drawPauseCard(ctx, game);
  else if (game.phase === PHASE.GARDEN_DONE || game.phase === PHASE.ALL_DONE) {
    drawFinishCard(ctx, game);
  }
}
