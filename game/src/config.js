// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds. */
export const STEP = 1 / 60;

/** One round per garden bed: grid size, words to harvest, seconds of sun. */
export const ROUNDS = [
  { cols: 5, rows: 5, target: 4, seconds: 100, plant: 5 },
  { cols: 6, rows: 6, target: 6, seconds: 110, plant: 7 },
  { cols: 6, rows: 6, target: 8, seconds: 120, plant: 8 },
];

export const MIN_WORD = 3;
export const MAX_WORD = 8;

/** Points per letter of a harvested word. */
export const POINTS_PER_LETTER = 10;
/** Extra points for a long word (6+ letters). */
export const LONG_WORD_BONUS = 30;
export const LONG_WORD_MIN = 6;

/** Multiplier when the word holds the round's bloom letter. */
export const BLOOM_MULTIPLIER = 2;
/** Multiplier when the word shares a letter with the previous harvested word. */
export const CROSS_MULTIPLIER = 2;
/** Seconds after a harvest during which the next word still counts as cross-pollination. */
export const CROSS_WINDOW = 12;

/** Letters weighted by how often they appear in English, for sprouting new tiles. */
export const LETTER_BAG =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

export const PALETTE = {
  backdrop: '#0e1f14',
  soil: '#1d3a24',
  soilDark: '#162e1c',
  leaf: '#3f9d4e',
  leafLight: '#7ed491',
  tile: '#f4ead2',
  tileEdge: '#d9c69a',
  tileSelected: '#ffd94d',
  tileBloom: '#ff7eb6',
  tileBloomEdge: '#e85d9e',
  path: '#ffd94d',
  text: '#f7f3e3',
  darkText: '#22301f',
  muted: '#a8c4a0',
  gold: '#ffd94d',
  pink: '#ff7eb6',
  red: '#ff6b5e',
  panel: '#17301e',
  panelEdge: '#2c5236',
  sun: '#ffb347',
  sky: '#123524',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letterbloom.best';
