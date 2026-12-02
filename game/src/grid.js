// The letter garden: a grid of letter tiles. Words are planted along wandering paths so the
// garden always holds real words to find; harvested tiles fall away and fresh letters sprout
// from the top, so the garden keeps changing as you play. No drawing and no browser in here.

import { LETTER_BAG, MIN_WORD } from './config.js';
import { WORDS } from './words.js';

/** The eight directions a word path may step: up, down, left, right and diagonals. */
const DIRS = [
  [-1, -1], [0, -1], [1, -1],
  [-1, 0], [1, 0],
  [-1, 1], [0, 1], [1, 1],
];

function randomLetter(random) {
  return LETTER_BAG[Math.floor(random() * LETTER_BAG.length)];
}

function inside(garden, col, row) {
  return col >= 0 && col < garden.cols && row >= 0 && row < garden.rows;
}

function indexOf(garden, col, row) {
  return row * garden.cols + col;
}

/**
 * Find a path of touching cells spelling `word` (each cell used once), or null. Depth-first
 * search from every cell holding the first letter.
 */
export function findWordPath(garden, word) {
  const letters = word.split('');
  const used = new Set();
  const path = [];
  function walk(col, row, at) {
    if (garden.cells[indexOf(garden, col, row)] !== letters[at]) return null;
    used.add(indexOf(garden, col, row));
    path.push({ col, row });
    if (at === letters.length - 1) return [...path];
    for (const [dc, dr] of DIRS) {
      const nc = col + dc;
      const nr = row + dr;
      if (!inside(garden, nc, nr) || used.has(indexOf(garden, nc, nr))) continue;
      const found = walk(nc, nr, at + 1);
      if (found) return found;
    }
    used.delete(indexOf(garden, col, row));
    path.pop();
    return null;
  }
  for (let row = 0; row < garden.rows; row += 1) {
    for (let col = 0; col < garden.cols; col += 1) {
      if (garden.cells[indexOf(garden, col, row)] !== letters[0]) continue;
      const found = walk(col, row, 0);
      if (found) return found;
    }
  }
  return null;
}

/** Any dictionary word the garden currently holds, shortest first, or null. */
export function findAnyWordPath(garden) {
  const candidates = WORDS.filter((w) => w.length >= MIN_WORD && w.length <= 6)
    .sort((a, b) => a.length - b.length);
  for (const word of candidates) {
    const path = findWordPath(garden, word);
    if (path) return { word, path };
  }
  return null;
}

/** A random wandering path of `length` cells, or null when none fits after the tries. */
function randomWalk(garden, random, length) {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const startCol = Math.floor(random() * garden.cols);
    const startRow = Math.floor(random() * garden.rows);
    const path = [{ col: startCol, row: startRow }];
    const used = new Set([indexOf(garden, startCol, startRow)]);
    let ok = true;
    while (path.length < length) {
      const last = path[path.length - 1];
      const options = [];
      for (const [dc, dr] of DIRS) {
        const nc = last.col + dc;
        const nr = last.row + dr;
        if (inside(garden, nc, nr) && !used.has(indexOf(garden, nc, nr))) options.push({ col: nc, row: nr });
      }
      if (options.length === 0) { ok = false; break; }
      const next = options[Math.floor(random() * options.length)];
      used.add(indexOf(garden, next.col, next.row));
      path.push(next);
    }
    if (ok) return path;
  }
  return null;
}

/** Plant one fresh dictionary word into the garden along a wandering path (the rescue move
 * when a harvest leaves the garden with no word left to find). Returns the word or null. */
export function plantOneWord(garden, random) {
  const pool = WORDS.filter((w) => w.length >= 4 && w.length <= 7);
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const word = pool[Math.floor(random() * pool.length)];
    const path = randomWalk(garden, random, word.length);
    if (!path) continue;
    word.split('').forEach((letter, i) => {
      garden.cells[indexOf(garden, path[i].col, path[i].row)] = letter;
    });
    return word;
  }
  return null;
}

/** Plant `count` dictionary words into the garden along wandering paths. Returns them. */
function plantWords(garden, random, count) {
  const planted = [];
  for (let n = 0; n < count; n += 1) {
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const word = plantOneWord(garden, random);
      if (word && !planted.includes(word)) {
        planted.push(word);
        break;
      }
    }
  }
  return planted;
}

export function createGarden(random, cols, rows, plantCount) {
  const garden = { cols, rows, cells: new Array(cols * rows).fill('') };
  for (let i = 0; i < garden.cells.length; i += 1) garden.cells[i] = randomLetter(random);
  const planted = plantWords(garden, random, plantCount);
  return { garden, planted };
}

/** Letter at a cell, or '' outside the garden. */
export function letterAt(garden, col, row) {
  return inside(garden, col, row) ? garden.cells[indexOf(garden, col, row)] : '';
}

/** Two cells touch (including diagonally) and are not the same cell. */
export function touches(a, b) {
  return a.col !== b.col || a.row !== b.row
    ? Math.abs(a.col - b.col) <= 1 && Math.abs(a.row - b.row) <= 1
    : false;
}

/**
 * Harvest the cells of a path: clear them, let the letters above fall into the gaps, and sprout
 * fresh letters at the top. Returns the letters that sprouted, for the renderer to animate.
 */
export function harvestPath(garden, random, path) {
  for (const cell of path) garden.cells[indexOf(garden, cell.col, cell.row)] = '';
  const sprouted = [];
  for (let col = 0; col < garden.cols; col += 1) {
    let write = garden.rows - 1;
    for (let row = garden.rows - 1; row >= 0; row -= 1) {
      const letter = garden.cells[indexOf(garden, col, row)];
      if (letter !== '') {
        garden.cells[indexOf(garden, col, write)] = letter;
        write -= 1;
      }
    }
    for (let row = write; row >= 0; row -= 1) {
      const letter = randomLetter(random);
      garden.cells[indexOf(garden, col, row)] = letter;
      sprouted.push({ col, row, letter });
    }
  }
  return sprouted;
}
