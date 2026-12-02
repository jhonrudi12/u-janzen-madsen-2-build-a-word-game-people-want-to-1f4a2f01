// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward from
// a fresh game: the play scene traces and harvests real planted words, leaving a third word
// half-traced on screen; the end scene plays all three rounds to the finish. The same seed always
// gives the same frame.

import { STEP } from './config.js';
import { EVENT_GAME_OVER } from './game.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Trace a word's path cell by cell, then harvest it. Returns the points, or 0. */
function harvestWord(game, word, path) {
  game.clearSelection();
  for (const cell of path) game.selectCell(cell.col, cell.row);
  const result = game.submitWord();
  return result.points;
}

/** Harvest as many planted words as the garden still shows, up to `limit` — and never past
 * the round's target, so a staged round ends the way a played one does. */
function harvestPlanted(game, limit) {
  let harvested = 0;
  for (let attempt = 0; attempt < 40 && harvested < limit; attempt += 1) {
    if (game.state.wordsFound >= game.state.target) break;
    const hint = game.hintPath();
    if (!hint) break;
    if (harvestWord(game, hint.word, hint.path) === 0) break;
    harvested += 1;
  }
  return harvested;
}

/**
 * Set `game` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, game) {
  game.start();
  if (name !== 'play' && name !== 'end') {
    // Title over a fresh garden, a few seconds of sun already burned for a lived-in look.
    for (let i = 0; i < 5 / STEP; i += 1) game.step(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  // Play: harvest two real words, then half-trace a third so the word bar and path show.
  harvestPlanted(game, 2);
  const hint = game.hintPath();
  if (hint) {
    game.clearSelection();
    // Trace the whole word, so the word bar shows a complete word about to be harvested.
    for (let i = 0; i < hint.path.length; i += 1) game.selectCell(hint.path[i].col, hint.path[i].row);
  }
  if (name === 'play') return { screen: SCREEN_PLAY, best: game.state.score };
  // End: finish the round, then play the remaining rounds out to the final screen.
  game.clearSelection();
  let guard = 0;
  while (!game.state.over && guard < 600) {
    guard += 1;
    harvestPlanted(game, 99);
    if (game.state.over) break;
    if (game.state.wordsFound >= game.state.target) {
      game.nextRound();
      continue;
    }
    break; // no more findable words: let the sun set instead.
  }
  while (!game.state.over) game.step(1);
  return { screen: SCREEN_OVER, best: game.state.score };
}
