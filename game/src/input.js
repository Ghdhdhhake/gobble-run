// Keyboard and pointer input. Ducking is a held state the loop reads every step; the rest —
// jump, confirm, pause, mute, restart — are one-shot presses queued as bit flags and taken
// once by the loop, so a press between two frames is never lost and never counted twice.
// A tap is a jump; a press held low on the screen is a duck, for thumbs.

export const ACTION_JUMP = 1;
export const ACTION_CONFIRM = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;
export const ACTION_RESTART = 16;

const JUMP = new Set(['Space', 'KeyW', 'ArrowUp']);
const DUCK = new Set(['KeyS', 'ArrowDown']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const RESTART = new Set(['KeyR']);
const GAME_KEYS = new Set([...JUMP, ...DUCK, ...CONFIRM, ...PAUSE, ...MUTE, ...RESTART]);

export function createInput(target) {
  let duckKey = false;
  let duckPointer = false;
  let pointerId = null;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (!GAME_KEYS.has(event.code)) return;
    if (DUCK.has(event.code)) duckKey = true;
    else if (!event.repeat) {
      if (JUMP.has(event.code)) actions |= ACTION_JUMP | ACTION_CONFIRM;
      else if (CONFIRM.has(event.code)) actions |= ACTION_CONFIRM;
      else if (PAUSE.has(event.code)) actions |= ACTION_PAUSE;
      else if (MUTE.has(event.code)) actions |= ACTION_MUTE;
      else if (RESTART.has(event.code)) actions |= ACTION_RESTART;
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (DUCK.has(event.code)) duckKey = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    duckKey = false;
    duckPointer = false;
    pointerId = null;
  });

  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    const low = event.clientY > rect.top + rect.height * 0.62;
    if (low) {
      duckPointer = true;
      pointerId = event.pointerId;
    } else {
      actions |= ACTION_JUMP | ACTION_CONFIRM;
    }
  });
  const releasePointer = (event) => {
    if (event.pointerId === pointerId) {
      duckPointer = false;
      pointerId = null;
    }
  };
  target.addEventListener('pointerup', releasePointer);
  target.addEventListener('pointercancel', releasePointer);

  return {
    /** Whether the turkey should be ducking right now (key held, or a low press held). */
    duck() {
      return duckKey || duckPointer;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
