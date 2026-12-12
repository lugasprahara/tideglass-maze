// minimap.js — the chart: a parchment map in the side panel that fills in as
// the boat sails. Charted channels are teal, uncharted garden is blank paper,
// and the key, gate, lever and boat are marked once their water is charted.

import { COLOURS, font } from './config.js';
import { cellAt } from './maze.js';
import { chartPercent } from './state.js';
import { roundRectPath } from './render.js';

/** Draw the chart inside the given rectangle; returns the rectangle used. */
export function drawChart(ctx, game, x, y, width, height) {
  const { maze } = game;
  ctx.fillStyle = COLOURS.chartPaper;
  roundRectPath(ctx, x, y, width, height, 12);
  ctx.fill();
  ctx.strokeStyle = COLOURS.parchmentEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = COLOURS.ink;
  ctx.font = font(900, 17);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CHART', x + 14, y + 20);
  ctx.textAlign = 'right';
  ctx.font = font(800, 16);
  ctx.fillStyle = '#0e7c86';
  ctx.fillText(`${chartPercent(game)}% charted`, x + width - 14, y + 20);

  const mapX = x + 14;
  const mapY = y + 38;
  const mapW = width - 28;
  const mapH = height - 54;
  const cell = Math.min(mapW / maze.cols, mapH / maze.rows);
  const ox = mapX + (mapW - cell * maze.cols) / 2;
  const oy = mapY + (mapH - cell * maze.rows) / 2;

  // Paper first, then charted water.
  ctx.fillStyle = COLOURS.chartUnknown;
  ctx.fillRect(ox, oy, cell * maze.cols, cell * maze.rows);
  for (let cy = 0; cy < maze.rows; cy++) {
    for (let cx = 0; cx < maze.cols; cx++) {
      if (!game.explored.has(`${cx},${cy}`)) continue;
      ctx.fillStyle = COLOURS.chartWater;
      ctx.fillRect(ox + cx * cell, oy + cy * cell, cell, cell);
    }
  }
  // Walls of charted cells, so the chart shows the real corridors.
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = Math.max(1.6, cell * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let cy = 0; cy < maze.rows; cy++) {
    for (let cx = 0; cx < maze.cols; cx++) {
      if (!game.explored.has(`${cx},${cy}`)) continue;
      const cellWalls = cellAt(maze, cx, cy);
      const px = ox + cx * cell;
      const py = oy + cy * cell;
      if (cellWalls.n) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (cellWalls.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      if (cx === maze.cols - 1 && cellWalls.e) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
      if (cy === maze.rows - 1 && cellWalls.s) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
    }
  }
  ctx.stroke();

  const marker = (cellPos, draw) => {
    if (!game.explored.has(`${cellPos.x},${cellPos.y}`)) return;
    draw(ox + (cellPos.x + 0.5) * cell, oy + (cellPos.y + 0.5) * cell);
  };
  // Pearls still waiting in charted water.
  for (const pearl of maze.pearls) {
    if (pearl.taken) continue;
    marker(pearl, (px, py) => {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#e58aa5';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(2.6, cell * 0.2), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }
  if (!game.hasKey) {
    marker(maze.key, (px, py) => {
      ctx.fillStyle = COLOURS.gold;
      ctx.strokeStyle = COLOURS.goldDeep;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(4, cell * 0.34), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7a5200';
      ctx.font = font(900, Math.max(9, cell * 0.5));
      ctx.textAlign = 'center';
      ctx.fillText('K', px, py + 0.5);
    });
  }
  marker(maze.lever, (px, py) => {
    ctx.fillStyle = COLOURS.red;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(3.4, cell * 0.27), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  });
  marker(maze.gate, (px, py) => {
    ctx.fillStyle = COLOURS.gold;
    ctx.strokeStyle = COLOURS.goldDeep;
    ctx.lineWidth = 1.8;
    const s = Math.max(5, cell * 0.42);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const radius = i % 2 === 0 ? s : s * 0.45;
      const px2 = px + Math.cos(angle) * radius;
      const py2 = py + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px2, py2);
      else ctx.lineTo(px2, py2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
  // The boat, always on its own chart.
  const boatX = ox + game.boat.x * cell;
  const boatY = oy + game.boat.y * cell;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = COLOURS.red;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(boatX, boatY, Math.max(4.2, cell * 0.34), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLOURS.red;
  ctx.beginPath();
  ctx.arc(boatX, boatY, Math.max(1.8, cell * 0.15), 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(138, 109, 59, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(ox, oy, cell * maze.cols, cell * maze.rows);
  return { x, y, width, height };
}
