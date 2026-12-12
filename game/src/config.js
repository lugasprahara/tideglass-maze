// config.js — every tuning number and colour for Tideglass Maze in one place.
// The three gardens grow in size, pearls, currents and par pressure; the palette is a
// sunlit tide-pool: teal water channels, warm sandstone walls, coral and hedge tops,
// and one golden gate that must read at thumbnail size.

export const VIEW = { width: 1280, height: 720 };

export const BOARD = { x: 26, y: 98, width: 902, height: 596 };
export const PANEL = { x: 950, y: 98, width: 304, height: 596 };
export const TOPBAR = { x: 26, y: 16, width: 1228, height: 66 };

export const GARDENS = [
  {
    name: 'Garden 1 · Shallows',
    short: 'Shallows',
    cols: 15, rows: 11, pearls: 6, currents: 3, sluices: 2,
    braid: 0.10, parSeconds: 75,
  },
  {
    name: 'Garden 2 · Coral Court',
    short: 'Coral Court',
    cols: 19, rows: 13, pearls: 8, currents: 5, sluices: 3,
    braid: 0.12, parSeconds: 110,
  },
  {
    name: 'Garden 3 · The Deep Chart',
    short: 'Deep Chart',
    cols: 23, rows: 15, pearls: 10, currents: 7, sluices: 4,
    braid: 0.14, parSeconds: 150,
  },
];

export const BOAT = {
  radius: 0.27,          // in cell units
  sailSpeed: 3.1,        // cells per second
  briskSpeed: 4.6,       // with Shift held
  accel: 14,
  bumpPenaltySeconds: 0.5,
  bumpCooldownSeconds: 0.9,
};

export const COLOURS = {
  ink: '#173f3a',
  inkSoft: 'rgba(23, 63, 58, 0.72)',
  parchment: '#fff6dd',
  parchmentEdge: '#e8d5a4',
  waterDeep: '#0e7c86',
  water: '#17a2a8',
  waterLight: '#4fd1c5',
  waterFoam: 'rgba(255, 255, 255, 0.55)',
  sand: '#f2d492',
  sandDark: '#dfba72',
  stone: '#e9c98a',
  stoneTop: '#f7e3ae',
  stoneShade: '#c9a45c',
  hedge: '#3e9b4f',
  hedgeDark: '#2c7a3c',
  hedgeLight: '#63c274',
  coral: '#ff7f6b',
  coralPink: '#ff9fb2',
  gold: '#f5b921',
  goldLight: '#ffd964',
  goldDeep: '#c98a0a',
  brass: '#d99a26',
  red: '#e5484d',
  panel: '#fffaf0',
  panelEdge: '#e3cf9f',
  chartPaper: '#fdf3d3',
  chartWater: '#25b3b8',
  chartUnknown: '#e9dcb8',
};

export const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

export function font(weight, size) {
  return `${weight} ${size}px ${FONT}`;
}
