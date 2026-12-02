// Keyboard and pointer input. Dragging across tiles (or clicking them one by one) traces a word;
// releasing the drag, or pressing Enter, submits it. One-shot presses (start, pause, hint,
// restart) are queued as bit flags and taken once by the loop, so a press between two frames is
// never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SUBMIT = 4;
export const ACTION_CLEAR = 8;
export const ACTION_HINT = 16;
export const ACTION_MUTE = 32;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const CLEAR = new Set(['Backspace', 'Delete']);
const HINT = new Set(['KeyH']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas, cellAt) {
  let actions = 0;
  let dragging = false;

  /** Cells traced in this drag, in order — the game itself validates the path. */
  const traced = [];
  const tracedListeners = new Set();

  function onTrace(fn) {
    tracedListeners.add(fn);
  }

  function traceCell(cell) {
    if (!cell) return;
    if (traced.some((c) => c.col === cell.col && c.row === cell.row)) return;
    traced.push(cell);
    for (const fn of tracedListeners) fn(cell);
  }

  function cellFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return cellAt(event.clientX - rect.left, event.clientY - rect.top);
  }

  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    traced.length = 0;
    canvas.setPointerCapture(event.pointerId);
    // A click also confirms: it starts the game from the title / round / over screens.
    actions |= ACTION_CONFIRM;
    traceCell(cellFromEvent(event));
    event.preventDefault();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    traceCell(cellFromEvent(event));
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!dragging) return;
    dragging = false;
    traceCell(cellFromEvent(event));
    if (traced.length > 0) actions |= ACTION_SUBMIT;
  });
  canvas.addEventListener('pointercancel', () => {
    dragging = false;
    traced.length = 0;
  });

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (CLEAR.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CLEAR;
    } else if (HINT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_HINT;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  // A key released while the tab is hidden never sends keyup: nothing held is tracked here.
  window.addEventListener('blur', () => {
    dragging = false;
    traced.length = 0;
  });

  return {
    onTrace,
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
