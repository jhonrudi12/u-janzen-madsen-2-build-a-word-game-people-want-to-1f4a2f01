// The game's rules and state, with no drawing and no browser in it: the rounds, the word the
// player is tracing, scoring (bloom letter, cross-pollination), the sun timer and the harvest.
// step() advances the timer and returns what happened as bit flags, so the caller can react
// without the game knowing about screens or sound.

import {
  BLOOM_MULTIPLIER, CROSS_MULTIPLIER, CROSS_WINDOW, LONG_WORD_BONUS, LONG_WORD_MIN,
  MIN_WORD, POINTS_PER_LETTER, ROUNDS,
} from './config.js';
import { WORD_SET } from './words.js';
import { createGarden, findAnyWordPath, findWordPath, harvestPath, letterAt, plantOneWord, touches } from './grid.js';
import { pick } from './random.js';

export const EVENT_HARVEST = 1;
export const EVENT_INVALID = 2;
export const EVENT_SHORT = 4;
export const EVENT_ROUND_CLEAR = 8;
export const EVENT_TIME_UP = 16;
export const EVENT_GAME_OVER = 32;

export const SUBMIT_OK = 'ok';
export const SUBMIT_NOT_WORD = 'not-word';
export const SUBMIT_TOO_SHORT = 'too-short';
export const SUBMIT_EMPTY = 'empty';

/** Letters that may bloom: common letters, so a bloom word is always findable. */
const BLOOM_LETTERS = 'AEINRSTLO';

export function createGame(random) {
  const state = {
    round: 0,
    garden: null,
    planted: [],
    bloom: 'E',
    score: 0,
    roundScore: 0,
    timeLeft: 0,
    found: [],
    selection: [],
    message: '',
    messageKind: '',
    lastWord: '',
    lastWordAt: -999,
    crossLeft: 0,
    wordsFound: 0,
    target: 0,
    over: false,
    won: false,
    elapsed: 0,
  };

  function startRound(index) {
    const spec = ROUNDS[index];
    const { garden, planted } = createGarden(random, spec.cols, spec.rows, spec.plant);
    state.round = index;
    state.garden = garden;
    state.planted = planted;
    state.bloom = pick(random, BLOOM_LETTERS.split(''));
    state.timeLeft = spec.seconds;
    state.target = spec.target;
    state.wordsFound = 0;
    state.roundScore = 0;
    state.found = [];
    state.selection = [];
    state.lastWord = '';
    state.lastWordAt = -999;
    state.crossLeft = 0;
    state.message = `Round ${index + 1}: harvest ${spec.target} words — bloom letter ${state.bloom} scores double!`;
    state.messageKind = 'info';
    state.elapsed = 0;
  }

  function start() {
    state.score = 0;
    state.roundScore = 0;
    state.over = false;
    state.won = false;
    startRound(0);
  }

  /** The word spelled by the current selection. */
  function selectedWord() {
    return state.selection.map((c) => letterAt(state.garden, c.col, c.row)).join('');
  }

  /** Add a cell to the selection when it touches the last one and is not already in it. */
  function selectCell(col, row) {
    const cell = { col, row };
    if (state.selection.some((c) => c.col === col && c.row === row)) return false;
    if (state.selection.length > 0 && !touches(state.selection[state.selection.length - 1], cell)) return false;
    state.selection.push(cell);
    return true;
  }

  function clearSelection() {
    state.selection = [];
  }

  function sharesLetter(a, b) {
    return a.split('').some((ch) => b.includes(ch));
  }

  /**
   * Submit the traced word. Scores it, harvests its tiles and sprouts fresh letters, or explains
   * why it does not count. Returns an event flag and the points earned (0 when it fails).
   */
  function submitWord() {
    const word = selectedWord();
    if (word.length === 0) return { event: 0, points: 0, result: SUBMIT_EMPTY };
    if (word.length < MIN_WORD) {
      state.message = `"${word}" is too short — words need ${MIN_WORD}+ letters.`;
      state.messageKind = 'bad';
      clearSelection();
      return { event: EVENT_SHORT, points: 0, result: SUBMIT_TOO_SHORT };
    }
    if (!WORD_SET.has(word)) {
      state.message = `"${word}" is not in the garden dictionary — try another path.`;
      state.messageKind = 'bad';
      clearSelection();
      return { event: EVENT_INVALID, points: 0, result: SUBMIT_NOT_WORD };
    }
    const path = [...state.selection];
    const isBloom = word.includes(state.bloom);
    const isCross = state.lastWord !== '' && sharesLetter(word, state.lastWord)
      && state.elapsed - state.lastWordAt <= CROSS_WINDOW;
    let points = word.length * POINTS_PER_LETTER;
    if (word.length >= LONG_WORD_MIN) points += LONG_WORD_BONUS;
    if (isBloom) points *= BLOOM_MULTIPLIER;
    if (isCross) points *= CROSS_MULTIPLIER;
    harvestPath(state.garden, random, path);
    // The garden must never run dry: if no word is left to find, plant a fresh one.
    if (!findAnyWordPath(state.garden)) plantOneWord(state.garden, random);
    state.score += points;
    state.roundScore += points;
    state.wordsFound += 1;
    state.found.push({ word, points, bloom: isBloom, cross: isCross });
    state.lastWord = word;
    state.lastWordAt = state.elapsed;
    state.crossLeft = CROSS_WINDOW;
    const tags = [isBloom ? 'BLOOM x2' : '', isCross ? 'CROSS-POLLINATION x2' : ''].filter(Boolean).join(' · ');
    state.message = `"${word}" +${points}${tags ? ` — ${tags}!` : ''}`;
    state.messageKind = 'good';
    clearSelection();
    let event = EVENT_HARVEST;
    if (state.wordsFound >= state.target) {
      if (state.round + 1 < ROUNDS.length) {
        event |= EVENT_ROUND_CLEAR;
      } else {
        state.over = true;
        state.won = true;
        event |= EVENT_GAME_OVER;
      }
    }
    return { event, points, result: SUBMIT_OK };
  }

  function nextRound() {
    startRound(state.round + 1);
  }

  /** One fixed step: the sun burns down and the cross-pollination window ticks away. */
  function step(dt) {
    if (state.over) return 0;
    state.elapsed += dt;
    state.timeLeft -= dt;
    state.crossLeft = Math.max(0, state.crossLeft - dt);
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.over = true;
      state.won = false;
      state.message = `The sun set on round ${state.round + 1}.`;
      state.messageKind = 'bad';
      return EVENT_TIME_UP | EVENT_GAME_OVER;
    }
    return 0;
  }

/** A planted word the autopilot (and the hint button) can trace, or any dictionary word the
 * garden currently holds when the planted ones have been harvested away. */
function hintPath() {
  for (const word of state.planted) {
    if (state.found.some((f) => f.word === word)) continue;
    const path = findWordPath(state.garden, word);
    if (path) return { word, path };
  }
  return findAnyWordPath(state.garden);
}

  start();
  return {
    state, start, startRound, selectCell, clearSelection, selectedWord,
    submitWord, nextRound, step, hintPath,
  };
}
