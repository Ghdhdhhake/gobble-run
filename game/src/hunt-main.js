// Farm Roundup's boot and loop: the page around the canvas is semantic HTML — the HUD,
// the start, help, pause and results overlays, the touch buttons — and this module wires
// it to the simulation in hunt-world.js. Input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints the farm. Held keys steer the farmer; a
// click or tap on the field sends him walking there; Space, E and Shift are the net, the
// bait and the dash, on keys and on the touch buttons alike.
//
// ?seed=N fixes the farm's pattern, like the escape's.
import { FIELD, HUNT, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createHuntWorld,
  HUNT_EVENT_BAIT,
  HUNT_EVENT_CATCH,
  HUNT_EVENT_DASH,
  HUNT_EVENT_GOLDEN,
  HUNT_EVENT_LOSE,
  HUNT_EVENT_NET,
  HUNT_EVENT_WIN,
} from './hunt-world.js';
import { createAudio } from './audio.js';
import { createHuntRenderer } from './hunt-render.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('hunt-canvas');
const status = document.getElementById('hunt-status');
const world = createHuntWorld(createRandom(seed));
const renderer = createHuntRenderer(canvas);
const audio = createAudio();

const hud = {
  count: document.getElementById('hud-count'),
  timer: document.getElementById('hud-timer'),
  score: document.getElementById('hud-score'),
  combo: document.getElementById('hud-combo'),
  pips: document.getElementById('bait-pips'),
  dash: document.getElementById('dash-state'),
};
const overlays = {
  start: document.getElementById('overlay-start'),
  help: document.getElementById('overlay-help'),
  pause: document.getElementById('overlay-pause'),
  over: document.getElementById('overlay-over'),
};
const overTitle = document.getElementById('over-title');
const overLine = document.getElementById('over-line');
const overStats = document.getElementById('over-stats');

let screen = 'start'; // 'start' | 'play' | 'paused' | 'over'
let helpOpen = false;
let accumulator = 0;
let last = performance.now();
const held = new Set();
let target = null;
let pressNet = false;
let pressBait = false;
let pressDash = false;

function announce(message) {
  status.textContent = message;
}

function showOnly(name) {
  for (const [key, el] of Object.entries(overlays)) {
    if (key !== 'help') el.hidden = key !== name;
  }
}

function startGame() {
  world.reset();
  accumulator = 0;
  target = null;
  pressNet = pressBait = pressDash = false;
  screen = 'play';
  showOnly(null);
  audio.unlock();
  audio.play('click');
  announce(`Roundup started. Catch ${HUNT.goal} turkeys before sunset.`);
}

function finishGame(won) {
  screen = 'over';
  const s = world.state;
  overTitle.textContent = won ? 'Full Coop!' : 'Sunset.';
  overLine.textContent = won
    ? 'Every last turkey is home before dark. The farm can breathe again.'
    : `The light is gone with ${HUNT.goal - s.caught} turkeys still out in the fields.`;
  overStats.textContent = `Score ${s.score} · Caught ${s.caught} of ${HUNT.goal}`;
  showOnly('over');
  announce(won ? `You won. Score ${s.score}.` : `Sunset. Caught ${s.caught} of ${HUNT.goal}. Score ${s.score}.`);
}

function setPaused(paused) {
  if (screen !== 'play' && screen !== 'paused') return;
  screen = paused ? 'paused' : 'play';
  showOnly(paused ? 'pause' : null);
  announce(paused ? 'Paused.' : 'Roundup resumed.');
}

// ---------------------------------------------------------------- input

const MOVE_KEYS = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};
const GAME_KEYS = new Set([...Object.keys(MOVE_KEYS), 'Space', 'KeyE', 'ShiftLeft', 'ShiftRight', 'Enter', 'KeyP', 'Escape', 'KeyM', 'KeyR']);

window.addEventListener('keydown', (event) => {
  if (!GAME_KEYS.has(event.code)) return;
  event.preventDefault();
  audio.unlock();
  if (MOVE_KEYS[event.code]) {
    held.add(event.code);
    target = null;
    return;
  }
  if (event.repeat) return;
  switch (event.code) {
    case 'Space':
      pressNet = true;
      break;
    case 'KeyE':
      pressBait = true;
      break;
    case 'ShiftLeft':
    case 'ShiftRight':
      pressDash = true;
      break;
    case 'Enter':
      if (screen === 'start' || screen === 'over') startGame();
      break;
    case 'KeyR':
      if (screen === 'over') startGame();
      break;
    case 'KeyP':
    case 'Escape':
      if (!helpOpen) setPaused(screen === 'play');
      break;
    case 'KeyM':
      announce(audio.toggleMute() ? 'Sound off.' : 'Sound on.');
      syncSoundButton();
      break;
    default:
      break;
  }
});
window.addEventListener('keyup', (event) => {
  held.delete(event.code);
});
window.addEventListener('blur', () => {
  held.clear();
});

/** A click on the field, in the farm's own coordinates: where the farmer should walk to. */
function fieldPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
  const ox = (rect.width - FIELD.width * scale) / 2;
  const oy = (rect.height - FIELD.height * scale) / 2;
  return {
    x: (event.clientX - rect.left - ox) / scale,
    y: (event.clientY - rect.top - oy) / scale,
  };
}
canvas.addEventListener('pointerdown', (event) => {
  audio.unlock();
  if (screen === 'play') target = fieldPoint(event);
});

function wireButton(id, fn) {
  const el = document.getElementById(id);
  el.addEventListener('click', (event) => {
    audio.unlock();
    fn();
    event.currentTarget.blur();
  });
  return el;
}
wireButton('btn-start', () => {
  if (screen === 'start') startGame();
});
wireButton('btn-again', () => {
  if (screen === 'over') startGame();
});
wireButton('btn-resume', () => setPaused(false));
wireButton('btn-pause', () => {
  if (!helpOpen) setPaused(screen === 'play');
});
const soundButton = wireButton('btn-sound', () => {
  announce(audio.toggleMute() ? 'Sound off.' : 'Sound on.');
  syncSoundButton();
});
function syncSoundButton() {
  soundButton.setAttribute('aria-pressed', String(audio.isMuted()));
  soundButton.classList.toggle('muted', audio.isMuted());
}
wireButton('btn-help', () => {
  helpOpen = true;
  overlays.help.hidden = false;
});
wireButton('btn-help-close', () => {
  helpOpen = false;
  overlays.help.hidden = true;
});

/** Touch buttons: a press is the same one-step press the keys make. */
function wireTouch(id, queue) {
  const el = document.getElementById(id);
  el.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    audio.unlock();
    queue();
  });
}
wireTouch('btn-net', () => {
  pressNet = true;
});
wireTouch('btn-bait', () => {
  pressBait = true;
});
wireTouch('btn-dash', () => {
  pressDash = true;
});

// ---------------------------------------------------------------- the loop

function controls() {
  let moveX = 0;
  let moveY = 0;
  for (const code of held) {
    const [dx, dy] = MOVE_KEYS[code];
    moveX += dx;
    moveY += dy;
  }
  const input = {
    moveX,
    moveY,
    target: moveX === 0 && moveY === 0 ? target : null,
    castNet: pressNet,
    dropBait: pressBait,
    dash: pressDash,
  };
  pressNet = pressBait = pressDash = false;
  return input;
}

function stepOnce() {
  const events = world.step(STEP, controls());
  if (events & HUNT_EVENT_NET) audio.play('net');
  if (events & HUNT_EVENT_CATCH) audio.play('catch');
  if (events & HUNT_EVENT_GOLDEN) audio.play('golden');
  if (events & HUNT_EVENT_BAIT) audio.play('bait');
  if (events & HUNT_EVENT_DASH) audio.play('dash');
  if (events & HUNT_EVENT_WIN) {
    audio.play('win');
    finishGame(true);
  } else if (events & HUNT_EVENT_LOSE) {
    audio.play('lose');
    finishGame(false);
  }
}

function syncHud() {
  const s = world.state;
  hud.count.textContent = String(s.caught);
  const left = Math.ceil(s.timeLeft);
  hud.timer.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
  hud.timer.classList.toggle('urgent', s.timeLeft <= 10 && s.outcome === null);
  hud.score.textContent = String(s.score).padStart(4, '0');
  if (s.combo >= 2 && s.comboTimer > 0) {
    hud.combo.hidden = false;
    hud.combo.textContent = `COMBO ×${s.combo}`;
  } else {
    hud.combo.hidden = true;
  }
  hud.pips.textContent = '●'.repeat(s.baitCharges) + '○'.repeat(HUNT.bait.charges - s.baitCharges);
  hud.dash.textContent = s.farmer.dashCooldown > 0 ? `${s.farmer.dashCooldown.toFixed(1)}s` : 'READY';
  hud.dash.classList.toggle('ready', s.farmer.dashCooldown <= 0);
}

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
  last = now;
  if (screen === 'play' && !helpOpen) {
    accumulator += elapsed;
    while (accumulator >= STEP && screen === 'play') {
      stepOnce();
      accumulator -= STEP;
    }
  } else if (screen === 'over') {
    // The world only breathes now; stepping advances its clock and nothing else.
    world.step(elapsed, {});
    accumulator = 0;
  } else {
    accumulator = 0;
  }
  renderer.draw(world.state);
  syncHud();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'play') setPaused(true);
});

showOnly('start');
syncSoundButton();
announce('Gobble Farm. Press Enter or the Enter the Farm button to start the roundup.');
requestAnimationFrame(frame);
