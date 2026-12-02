// Boot and the one loop: input is read every frame, the timer advances in fixed 1/60 s steps,
// and the renderer paints what is there. The game moves between five screens: title, play,
// paused, round-clear and game over.
//
// ?seed=N fixes the garden. ?shot=start|play|end (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createGame, EVENT_GAME_OVER, EVENT_HARVEST, EVENT_INVALID, EVENT_ROUND_CLEAR, EVENT_SHORT, EVENT_TIME_UP } from './game.js';
import { ACTION_CLEAR, ACTION_CONFIRM, ACTION_HINT, ACTION_MUTE, ACTION_PAUSE, ACTION_SUBMIT, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_ROUND, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.cellAtPoint(x, y));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let hint = null;
  let hintUntil = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each harvest.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    game.start();
    hint = null;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. Harvest ${game.state.target} words before the sun sets. Bloom letter ${game.state.bloom}.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (game.state.score > best) {
      best = game.state.score;
      saveBest(best);
    }
    announce(game.state.won
      ? `Garden in full bloom! Final score ${game.state.score}. Best ${best}.`
      : `The sun has set. Final score ${game.state.score}. Best ${best}.`);
  }

  function reactTo(event, points) {
    if (event & EVENT_HARVEST) {
      sound.harvest();
      announce(game.state.message);
    }
    if (event & (EVENT_INVALID | EVENT_SHORT)) {
      sound.invalid();
      announce(game.state.message);
    }
    if (event & EVENT_ROUND_CLEAR) {
      sound.fanfare();
      screen = SCREEN_ROUND;
      announce(`Round ${game.state.round + 1} cleared!`);
    }
    if (event & EVENT_TIME_UP) {
      sound.invalid();
    }
    if (event & EVENT_GAME_OVER) endGame();
  }

  function submitTraced() {
    if (screen !== SCREEN_PLAY) return;
    reactTo(game.submitWord().event, 0);
    hint = null;
    renderer.setHint(null);
  }

  // Each traced cell joins the selection with a pluck; a cell the rules reject is ignored.
  input.onTrace((cell) => {
    if (screen !== SCREEN_PLAY) return;
    if (game.selectCell(cell.col, cell.row)) sound.pluck(game.state.selection.length);
  });

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_SUBMIT && screen === SCREEN_PLAY) {
      submitTraced();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_ROUND) {
      game.nextRound();
      screen = SCREEN_PLAY;
      announce(`Round ${game.state.round + 1}. Harvest ${game.state.target} words. Bloom letter ${game.state.bloom}.`);
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_CLEAR && screen === SCREEN_PLAY) game.clearSelection();
    if (actions & ACTION_HINT && screen === SCREEN_PLAY) {
      const found = game.hintPath();
      if (found) {
        hint = found.path;
        hintUntil = performance.now() + 4000;
        renderer.setHint(hint);
        announce(`Hint: a ${found.word.length}-letter word is hiding in the garden.`);
      }
    }
  }

  function step() {
    if (screen !== SCREEN_PLAY) return;
    const events = game.step(STEP);
    reactTo(events, 0);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (hint && now > hintUntil) {
      hint = null;
      renderer.setHint(null);
    }
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(game.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the sun set unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Letterbloom. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
