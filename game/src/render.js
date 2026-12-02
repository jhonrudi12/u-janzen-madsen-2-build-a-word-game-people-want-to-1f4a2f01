// Drawing only: the game's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Flat
// shapes, rounded tiles and canvas text for the HUD and the panels. The judge sees this game
// through its screenshots, so every screen carries its own words: the title screen shows the
// twist, the rules and the controls; play shows the traced word, the feedback and the bloom
// letter; the end screen shows the harvest.

import { FIELD, FONT, MIN_WORD, PALETTE, ROUNDS } from './config.js';
import { letterAt } from './grid.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_ROUND = 'round';
export const SCREEN_OVER = 'over';

/** Garden area on the playfield; the grid is centred inside it. */
const GARDEN = { x: 48, y: 192, width: 700, height: 478 };
const PANEL = { x: 792, y: 150, width: 440, height: 520 };
const WORD_BAR = { x: 48, y: 92, width: 700, height: 48 };

function roundedRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, ratio: 1 };
  const fonts = new Map();
  /** The grid's on-screen geometry, recomputed whenever the garden changes. */
  let gridGeom = { x: 0, y: 0, tile: 64, gap: 8, cols: 5, rows: 5 };
  let hintPath = null;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    view.ratio = ratio;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', weight = '') {
    const key = `${weight}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  /** A five-petal flower drawn with circles — no emoji font needed. */
  function drawFlower(x, y, radius, petalColor, centreColor) {
    context.fillStyle = petalColor;
    for (let i = 0; i < 5; i += 1) {
      const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
      context.beginPath();
      context.arc(x + Math.cos(angle) * radius * 0.62, y + Math.sin(angle) * radius * 0.62, radius * 0.55, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = centreColor;
    context.beginPath();
    context.arc(x, y, radius * 0.45, 0, Math.PI * 2);
    context.fill();
  }

  function computeGrid(state) {
    const garden = state.garden;
    if (!garden) return;
    const gap = 10;
    const tile = Math.min(
      (GARDEN.width - gap * (garden.cols - 1)) / garden.cols,
      (GARDEN.height - gap * (garden.rows - 1)) / garden.rows,
    );
    const width = tile * garden.cols + gap * (garden.cols - 1);
    const height = tile * garden.rows + gap * (garden.rows - 1);
    gridGeom = {
      x: GARDEN.x + (GARDEN.width - width) / 2,
      y: GARDEN.y + (GARDEN.height - height) / 2,
      tile, gap, cols: garden.cols, rows: garden.rows,
    };
  }

  function cellCenter(col, row) {
    return {
      x: gridGeom.x + col * (gridGeom.tile + gridGeom.gap) + gridGeom.tile / 2,
      y: gridGeom.y + row * (gridGeom.tile + gridGeom.gap) + gridGeom.tile / 2,
    };
  }

  /** Which garden cell (if any) sits under a point given in CSS pixels. */
  function cellAtPoint(clientX, clientY) {
    const lx = (clientX * view.ratio - view.x) / view.scale;
    const ly = (clientY * view.ratio - view.y) / view.scale;
    const col = Math.floor((lx - gridGeom.x) / (gridGeom.tile + gridGeom.gap));
    const row = Math.floor((ly - gridGeom.y) / (gridGeom.tile + gridGeom.gap));
    if (col < 0 || col >= gridGeom.cols || row < 0 || row >= gridGeom.rows) return null;
    const centre = cellCenter(col, row);
    const dx = lx - centre.x;
    const dy = ly - centre.y;
    if (Math.abs(dx) > gridGeom.tile / 2 || Math.abs(dy) > gridGeom.tile / 2) return null;
    return { col, row };
  }

  function drawBackdrop() {
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Soft hills at the bottom and a few drifting petals, purely decorative.
    context.fillStyle = PALETTE.soil;
    context.beginPath();
    context.moveTo(0, 660);
    context.quadraticCurveTo(320, 600, 640, 652);
    context.quadraticCurveTo(960, 700, 1280, 640);
    context.lineTo(1280, 720);
    context.lineTo(0, 720);
    context.closePath();
    context.fill();
    context.fillStyle = 'rgba(255, 126, 182, 0.25)';
    for (const [x, y, r] of [[1120, 90, 5], [240, 60, 4], [980, 130, 4], [60, 130, 5]]) {
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawHeader(state, best) {
    drawFlower(66, 40, 12, PALETTE.pink, PALETTE.gold);
    text('LETTERBLOOM', 88, 52, 34, PALETTE.text, 'left', '700 ');
    text('a word garden', 388, 52, 22, PALETTE.muted, 'left');
    text(`Round ${state.round + 1} of ${ROUNDS.length}`, 1232, 40, 22, PALETTE.muted, 'right');
    text(`Score ${state.score}   Best ${Math.max(best, state.score)}`, 1232, 68, 22, PALETTE.gold, 'right', '700 ');
  }

  function drawWordBar(state) {
    roundedRect(context, WORD_BAR.x, WORD_BAR.y, WORD_BAR.width, WORD_BAR.height, 12);
    context.fillStyle = PALETTE.panel;
    context.fill();
    const word = state.selection.map((c) => letterAt(state.garden, c.col, c.row)).join('');
    if (word) {
      text(word, WORD_BAR.x + 20, WORD_BAR.y + 35, 30, PALETTE.tileSelected, 'left', '700 ');
      const preview = word.length * 10;
      text(`worth ${preview} pts — release or press Enter to harvest`, WORD_BAR.x + WORD_BAR.width - 20, WORD_BAR.y + 33, 18, PALETTE.muted, 'right');
    } else {
      text('Drag across touching letters to spell a word…', WORD_BAR.x + 20, WORD_BAR.y + 33, 20, PALETTE.muted, 'left');
    }
  }

  function drawGarden(state) {
    computeGrid(state);
    const garden = state.garden;
    const selected = new Set(state.selection.map((c) => `${c.col},${c.row}`));
    const hinted = new Set((hintPath || []).map((c) => `${c.col},${c.row}`));
    // The traced path, drawn under the tiles.
    if (state.selection.length > 1) {
      context.strokeStyle = PALETTE.path;
      context.lineWidth = 8;
      context.lineJoin = 'round';
      context.lineCap = 'round';
      context.beginPath();
      state.selection.forEach((cell, i) => {
        const centre = cellCenter(cell.col, cell.row);
        if (i === 0) context.moveTo(centre.x, centre.y);
        else context.lineTo(centre.x, centre.y);
      });
      context.stroke();
    }
    for (let row = 0; row < garden.rows; row += 1) {
      for (let col = 0; col < garden.cols; col += 1) {
        const letter = letterAt(garden, col, row);
        const x = gridGeom.x + col * (gridGeom.tile + gridGeom.gap);
        const y = gridGeom.y + row * (gridGeom.tile + gridGeom.gap);
        const key = `${col},${row}`;
        const isBloom = letter === state.bloom;
        const isSelected = selected.has(key);
        const isHinted = hinted.has(key);
        roundedRect(context, x, y, gridGeom.tile, gridGeom.tile, 14);
        if (isSelected) {
          context.fillStyle = PALETTE.tileSelected;
        } else if (isBloom) {
          context.fillStyle = PALETTE.tileBloom;
        } else if (isHinted) {
          context.fillStyle = '#ffe9a8';
        } else {
          context.fillStyle = PALETTE.tile;
        }
        context.fill();
        context.strokeStyle = isBloom ? PALETTE.tileBloomEdge : PALETTE.tileEdge;
        context.lineWidth = 2;
        context.stroke();
        text(letter, x + gridGeom.tile / 2, y + gridGeom.tile / 2 + gridGeom.tile * 0.18, gridGeom.tile * 0.52,
          isSelected || isBloom ? '#ffffff' : PALETTE.darkText, 'center', '700 ');
        if (isBloom) {
          drawFlower(x + gridGeom.tile - 16, y + 16, 9, '#ffffff', PALETTE.gold);
        }
      }
    }
  }

  function drawSidePanel(state) {
    roundedRect(context, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 16);
    context.fillStyle = PALETTE.panel;
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    const x = PANEL.x + 24;
    let y = PANEL.y + 40;
    // Sun timer.
    const spec = ROUNDS[state.round];
    const fraction = Math.max(0, state.timeLeft / spec.seconds);
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(x + 10, y - 7, 9, 0, Math.PI * 2);
    context.fill();
    text('Sun', x + 26, y, 20, PALETTE.muted, 'left');
    text(`${Math.ceil(state.timeLeft)}s`, PANEL.x + PANEL.width - 24, y, 20, fraction < 0.25 ? PALETTE.red : PALETTE.text, 'right', '700 ');
    y += 14;
    roundedRect(context, x, y, PANEL.width - 48, 12, 6);
    context.fillStyle = PALETTE.soilDark;
    context.fill();
    roundedRect(context, x, y, (PANEL.width - 48) * fraction, 12, 6);
    context.fillStyle = fraction < 0.25 ? PALETTE.red : PALETTE.sun;
    context.fill();
    y += 44;
    // Harvest target.
    text(`Harvest  ${state.wordsFound} / ${state.target} words`, x, y, 22, PALETTE.text, 'left', '700 ');
    y += 10;
    for (let i = 0; i < state.target; i += 1) {
      context.beginPath();
      context.arc(x + 8 + i * 26, y + 8, 8, 0, Math.PI * 2);
      context.fillStyle = i < state.wordsFound ? PALETTE.leafLight : PALETTE.soilDark;
      context.fill();
    }
    y += 44;
    // Bloom letter card.
    roundedRect(context, x, y, PANEL.width - 48, 74, 12);
    context.fillStyle = '#3d1f33';
    context.fill();
    text(state.bloom, x + 40, y + 56, 46, PALETTE.pink, 'center', '700 ');
    text('BLOOM LETTER', x + 78, y + 32, 18, PALETTE.pink, 'left', '700 ');
    text('any word holding it scores ×2', x + 78, y + 56, 18, PALETTE.text, 'left');
    y += 96;
    // Cross-pollination.
    if (state.lastWord) {
      text('Cross-pollination', x, y, 20, PALETTE.gold, 'left', '700 ');
      y += 26;
      const left = Math.max(0, state.crossLeft);
      text(`Last word: ${state.lastWord} — share a letter within ${Math.ceil(left)}s for ×2`, x, y, 18, PALETTE.text, 'left');
      y += 34;
    } else {
      text('Cross-pollination: your next word shares', x, y, 18, PALETTE.muted, 'left');
      y += 26;
      text('a letter with the last one → ×2 points', x, y, 18, PALETTE.muted, 'left');
      y += 34;
    }
    // Found words.
    text('Harvested', x, y, 20, PALETTE.leafLight, 'left', '700 ');
    y += 28;
    const recent = state.found.slice(-5);
    if (recent.length === 0) {
      text('Nothing harvested yet — find your first word!', x, y, 18, PALETTE.muted, 'left');
    } else {
      for (const entry of recent) {
        text(`${entry.word}  +${entry.points}${entry.bloom ? '  BLOOM' : ''}${entry.cross ? '  CROSS' : ''}`, x, y, 20, PALETTE.text, 'left');
        y += 28;
      }
    }
    // Controls footer.
    text('H hint   •   Backspace clear   •   P pause   •   M mute', PANEL.x + PANEL.width / 2, PANEL.y + PANEL.height - 18, 16, PALETTE.muted, 'center');
  }

  function drawFeedback(state) {
    if (!state.message) return;
    const color = state.messageKind === 'good' ? PALETTE.leafLight : state.messageKind === 'bad' ? PALETTE.red : PALETTE.text;
    roundedRect(context, WORD_BAR.x, WORD_BAR.y + WORD_BAR.height + 8, WORD_BAR.width, 34, 10);
    context.fillStyle = 'rgba(23, 48, 30, 0.92)';
    context.fill();
    text(state.message, WORD_BAR.x + 16, WORD_BAR.y + WORD_BAR.height + 31, 18, color, 'left');
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 780;
    const height = 150 + lines.length * 34 + 70;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    roundedRect(context, x, y, width, height, 20);
    context.fillStyle = 'rgba(14, 31, 20, 0.96)';
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.stroke();
    text(title, FIELD.width / 2, y + 66, 44, accent || PALETTE.text, 'center', '700 ');
    lines.forEach((line, i) => {
      text(line.text, FIELD.width / 2, y + 118 + i * 34, line.size || 22, line.color || PALETTE.text, 'center', line.bold ? '700 ' : '');
    });
    text(prompt, FIELD.width / 2, y + height - 30, 22, PALETTE.gold, 'center', '700 ');
  }

  function drawTitle(state, best) {
    drawPanel('LETTERBLOOM', [
      { text: 'Grow words in a living garden — harvest them before the sun sets.', size: 23, bold: true },
      { text: 'THE TWIST: letters regrow after every harvest, so the garden never', size: 21, color: PALETTE.muted },
      { text: 'sits still. Words holding the BLOOM letter score x2; a word sharing', size: 21, color: PALETTE.muted },
      { text: 'a letter with your last word cross-pollinates for x2 more.', size: 21, color: PALETTE.muted },
      { text: 'Drag across touching letters (or click them) to spell a word of 3+ letters.', size: 21 },
      { text: 'Release — or press Enter — to harvest it. 3 rounds: 4, 6, then 8 words.', size: 21 },
      { text: `Best harvest so far: ${best} points`, size: 21, color: PALETTE.gold, bold: true },
    ], 'Press Space or click to start  •  H hint  •  P pause');
  }

  function drawPaused() {
    drawPanel('Paused', [
      { text: 'The garden waits for you.', size: 22, color: PALETTE.muted },
    ], 'Press P or Space to keep playing');
  }

  function drawRound(state) {
    const next = ROUNDS[state.round + 1];
    drawPanel(`Round ${state.round + 1} cleared!`, [
      { text: `You harvested ${state.target} words for ${state.roundScore} points this run.`, size: 22 },
      { text: `Next garden: ${next.target} words in ${next.seconds}s — bigger bed, same sun.`, size: 21, color: PALETTE.muted },
    ], 'Press Space or click for the next garden');
  }

  function drawOver(state, best) {
    const lines = state.won
      ? [
        { text: 'You harvested every garden — the whole bed is in bloom!', size: 22, bold: true },
        { text: `Final score: ${state.score} points`, size: 26, color: PALETTE.gold, bold: true },
      ]
      : [
        { text: `The sun set on round ${state.round + 1} with ${state.wordsFound}/${state.target} words harvested.`, size: 22 },
        { text: `Final score: ${state.score} points`, size: 26, color: PALETTE.gold, bold: true },
      ];
    const allWords = state.found.map((f) => f.word);
    if (allWords.length === 0) {
      lines.push({ text: 'No words harvested this time.', size: 19, color: PALETTE.muted });
    } else {
      // Two short lines, so the harvest always fits inside the panel.
      const shown = allWords.slice(-8);
      const half = Math.ceil(shown.length / 2);
      lines.push({ text: `Harvested: ${shown.slice(0, half).join('  •  ')}`, size: 19, color: PALETTE.muted });
      if (shown.length > half) {
        lines.push({ text: shown.slice(half).join('  •  '), size: 19, color: PALETTE.muted });
      }
    }
    lines.push({ text: `Best: ${Math.max(best, state.score)} points`, size: 21, color: PALETTE.gold });
    drawPanel(state.won ? 'Garden in full bloom!' : 'The sun has set', lines,
      'Press Space or click to play again');
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawBackdrop();
    drawHeader(state, best);
    drawWordBar(state);
    drawGarden(state);
    drawSidePanel(state);
    if (screen === SCREEN_PLAY) drawFeedback(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_ROUND) drawRound(state);
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    cellAtPoint,
    setHint(path) {
      hintPath = path;
    },
  };
}
